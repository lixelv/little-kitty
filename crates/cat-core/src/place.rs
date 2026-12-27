/// A screen's free area, in points, the main screen's top left corner being zero.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Rect {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

impl Rect {
    /// Whether the point is in it or no farther from it than its own width.
    pub fn near(&self, (x, y): (f64, f64)) -> bool {
        x >= self.x - self.w && x <= self.x + 2. * self.w && y >= self.y - self.w && y <= self.y + self.h + self.w
    }
}

/// From the corner, on the first start.
const MARGIN: f64 = 24.;

/// Where the window goes: where it was left, moved as little as needed to be whole on one of the screens. The first screen is the main one.
pub fn visible_place(saved: Option<(f64, f64)>, size: (f64, f64), screens: &[Rect]) -> (f64, f64) {
    let Some(main) = screens.first() else { return saved.unwrap_or((0., 0.)) };
    let Some((x, y)) = saved else { return (main.x + main.w - size.0 - MARGIN, main.y + main.h - size.1 - MARGIN) };
    let moved = |s: &Rect| (x.min(s.x + s.w - size.0).max(s.x), y.min(s.y + s.h - size.1).max(s.y));
    let distance = |s: &Rect| (moved(s).0 - x).hypot(moved(s).1 - y);
    let nearest = screens.iter().min_by(|a, b| distance(a).total_cmp(&distance(b))).unwrap_or(main);
    moved(nearest)
}

/// Where the window goes when its size changes: the cat stays standing where it stood, as far as the screen lets it.
pub fn resized(place: (f64, f64), from: (f64, f64), to: (f64, f64), screens: &[Rect]) -> (f64, f64) {
    visible_place(Some((place.0 + (from.0 - to.0) / 2., place.1 + from.1 - to.1)), to, screens)
}

/// Between the cat and what opens beside it.
const GAP: f64 = 8.;

/// Where a window goes that opens beside the cat: on its left if there is room, else on its right, their lower edges in line,
/// and moved up or down until it is whole on the cat's screen. `size` and the screens are in the same units as the cat.
pub fn beside(cat: Rect, size: (f64, f64), screens: &[Rect]) -> (f64, f64) {
    let middle = (cat.x + cat.w / 2., cat.y + cat.h / 2.);
    let far = |s: &Rect| (middle.0 - middle.0.clamp(s.x, s.x + s.w)).hypot(middle.1 - middle.1.clamp(s.y, s.y + s.h));
    let left = cat.x - GAP - size.0;
    let Some(screen) = screens.iter().min_by(|a, b| far(a).total_cmp(&far(b))) else { return (left, cat.y) };
    let x = if left >= screen.x { left } else { (cat.x + cat.w).max(screen.x) + GAP };
    (x, (cat.y + cat.h - size.1).min(screen.y + screen.h - size.1).max(screen.y))
}

#[cfg(test)]
mod tests {
    use super::*;

    const MAIN: Rect = Rect { x: 0., y: 0., w: 1440., h: 900. };
    #[test]
    fn near_is_around_it() {
        let cat = Rect { x: 100., y: 100., w: 88., h: 124. };
        for (at, near) in [((140., 160.), true), ((20., 160.), true), ((270., 310.), true), ((0., 160.), false), ((140., 320.), false), ((290., 160.), false)] {
            assert_eq!(cat.near(at), near, "{at:?}");
        }
    }

    const LEFT: Rect = Rect { x: -1920., y: 0., w: 1920., h: 1080. };
    const SIZE: (f64, f64) = (88., 124.);

    #[test]
    fn it_stays_where_it_was_put() {
        assert_eq!(visible_place(Some((-500., 300.)), SIZE, &[MAIN, LEFT]), (-500., 300.));
    }

    #[test]
    fn it_comes_back_when_its_screen_is_gone() {
        assert_eq!(visible_place(Some((-500., 300.)), SIZE, &[MAIN]), (0., 300.));
    }

    #[test]
    fn it_is_whole_on_the_screen() {
        assert_eq!(visible_place(Some((1400., 880.)), SIZE, &[MAIN]), (1352., 776.));
    }

    #[test]
    fn between_two_screens_it_goes_to_the_one_with_more_of_it() {
        assert_eq!(visible_place(Some((-60., 300.)), SIZE, &[MAIN, LEFT]), (-88., 300.));
    }

    #[test]
    fn what_opens_beside_it_is_whole_on_the_screen_and_not_over_it() {
        let size = (312., 356.);
        let at = |x, y| beside(Rect { x, y, w: 88., h: 124. }, size, &[MAIN, LEFT]);
        // On the left, their lower edges in line; on the right where there is no room.
        assert_eq!(at(1000., 600.), (680., 368.));
        assert_eq!(at(100., 600.), (196., 368.));
        for (x, y) in [(0., 0.), (1352., 0.), (0., 776.), (1352., 776.), (-1920., 0.), (-88., 956.), (-40., 300.)] {
            let ((left, top), cat) = (at(x, y), Rect { x, y, w: 88., h: 124. });
            assert!(left >= cat.x + cat.w || left + size.0 <= cat.x, "over the cat at {x}, {y}");
            assert!([MAIN, LEFT].iter().any(|s| left >= s.x && top >= s.y && left + size.0 <= s.x + s.w && top + size.1 <= s.y + s.h), "cut off at {x}, {y}: {left}, {top}");
        }
    }

    #[test]
    fn it_grows_from_where_it_stands() {
        let large = (132., 186.);
        let bigger = |place| resized(place, SIZE, large, &[MAIN, LEFT]);
        // The bottom and the middle stay.
        assert_eq!(bigger((500., 776.)), (478., 714.));
        assert_eq!(resized((478., 714.), large, SIZE, &[MAIN, LEFT]), (500., 776.));
        // At the edges it is whole on the screen it is on.
        assert_eq!(bigger((1352., 776.)), (1308., 714.));
        assert_eq!(bigger((0., 0.)), (0., 0.));
        assert_eq!(bigger((-1920., 956.)), (-1920., 894.));
    }

    #[test]
    fn at_first_it_sits_in_the_main_screens_corner() {
        assert_eq!(visible_place(None, SIZE, &[MAIN, LEFT]), (1328., 752.));
    }

    #[test]
    fn without_screens_it_does_not_move() {
        assert_eq!(visible_place(Some((5., 6.)), SIZE, &[]), (5., 6.));
    }
}
