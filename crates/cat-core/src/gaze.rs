//! When the page has to hear where the pointer is. Far from the cat only its eyes follow, and those look one of eight ways.
use std::time::{Duration, Instant};

/// The cat has to know once in a while that somebody is there, or it would fall asleep.
const AGAIN: Duration = Duration::from_secs(1);
/// Where `lookAt` in src/cat/cat-art.ts turns the eyes: this share of the way aside or down, and it holds on to where it looked by so much.
const TURNS: f64 = 0.382_683_432_365_089_8;
const HOLDS: f64 = 0.07;

/// On which side of the two borders a pointer that far from the face is, across and down. While that stays, so do the eyes.
fn way(dx: f64, dy: f64) -> [i8; 2] {
    let far = dx.hypot(dy);
    [dx, dy].map(|v| {
        let share = v.abs() / far;
        let passed = i8::from(share > TURNS - HOLDS) + i8::from(share > TURNS + HOLDS);
        if v < 0. { -passed } else { passed }
    })
}

/// What the page was told last.
#[derive(Default)]
pub struct Gaze {
    told: Option<(Instant, [i8; 2])>,
}

impl Gaze {
    /// The pointer has moved and is so far from the face: is the page to be told? `must` when more than the eyes may depend on it.
    /// After a rest the first move always is: the last one is long ago then.
    pub fn moved(&mut self, dx: f64, dy: f64, must: bool, now: Instant) -> bool {
        let way = way(dx, dy);
        let tells = must || self.told.is_none_or(|(at, before)| before != way || now.duration_since(at) >= AGAIN);
        if tells {
            self.told = Some((now, way));
        }
        tells
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const LOOK: Duration = Duration::from_millis(100);

    /// `lookAt` as the page has it, for a pointer that is not near.
    fn look_at(dx: f64, dy: f64, was: [i8; 2]) -> [i8; 2] {
        let far = dx.hypot(dy);
        let turn = |v: f64, before: i8| {
            let holds = match before {
                _ if was == [0, 0] => 0.,
                0 => HOLDS,
                _ => -HOLDS,
            };
            if v.abs() / far > TURNS + holds { v.signum() as i8 } else { 0 }
        };
        [turn(dx, was[0]), turn(dy, was[1])]
    }

    #[test]
    fn the_eyes_look_where_they_would_if_all_was_told() {
        let start = Instant::now();
        let (mut gaze, mut all, mut page) = (Gaze::default(), [0, 0], [0, 0]);
        let (mut told, mut seed) = (0, 7_u64);
        let mut chance = || {
            seed = seed * 48271 % 2_147_483_647;
            seed as f64 / 2_147_483_647.
        };
        let (mut angle, mut speed) = (0_f64, 0.);
        for i in 0..20_000 {
            if chance() < 0.1 {
                speed = (chance() - 0.5) * chance() * 1.5;
            }
            angle += speed;
            let far = 150. + 1000. * chance();
            let (dx, dy) = (far * angle.cos(), far * angle.sin());
            all = look_at(dx, dy, all);
            if gaze.moved(dx, dy, false, start + LOOK * i) {
                page = look_at(dx, dy, page);
                told += 1;
            }
            assert_eq!(page, all, "{i}");
        }
        assert!(told < 12_000, "{told}");
    }

    #[test]
    fn a_pointer_that_goes_one_way_is_told_of_once_a_second() {
        let start = Instant::now();
        let mut gaze = Gaze::default();
        let told: Vec<u32> = (0..35).filter(|i| gaze.moved(-600. - f64::from(*i), -20., false, start + LOOK * *i)).collect();
        assert_eq!(told, [0, 10, 20, 30]);
        // It has rested, and the cat may be asleep: at once.
        assert!(gaze.moved(-640., -20., false, start + LOOK * 400));
        // Another side of the cat.
        assert!(gaze.moved(-640., -400., false, start + LOOK * 401));
        assert!(!gaze.moved(-641., -400., false, start + LOOK * 402));
        // In the hand, near the cat or just gone from there: always.
        assert!(gaze.moved(-641., -400., true, start + LOOK * 403));
    }
}
