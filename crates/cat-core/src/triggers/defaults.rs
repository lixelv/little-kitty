//! The app's own triggers. Their ids are the events that config.json has always known.
use crate::Event;

macro_rules! texts {
    ($($event:ident $file:literal)*) => {
        [$((Event::$event, include_str!(concat!("defaults/", $file, ".lua")))),*]
    };
}

/// In the order in which they are shown.
pub const DEFAULTS: [(Event, &str); 16] = texts! {
    Always "always" NewYear "new-year" Spring "spring" Summer "summer" Autumn "autumn" Winter "winter" KnowledgeDay "knowledge-day" Halloween "halloween"
    AudioPlaying "audio-playing" VideoPlaying "video-playing" VideoFullscreen "video-fullscreen" AirpodsConnected "airpods-connected" Focus "focus" Offline "offline" Drive "drive" Screenshot "screenshot"
};

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{Clock, Facts, Media, Medium, Order, Playback, Script, TriggerId};

    fn on(facts: &Facts, clock: &Clock) -> Vec<Event> {
        DEFAULTS.iter().filter(|(_, text)| Script::load(text, facts, clock).unwrap().see(facts, clock).unwrap()).map(|(event, _)| *event).collect()
    }

    fn day(date: &str) -> Clock {
        let mut parts = date.split('-').map(|part| part.parse::<u32>().unwrap());
        let mut next = || parts.next().unwrap();
        Clock { year: next() as i32, month: next(), day: next(), ..Clock::default() }
    }

    /// The table that rules.test.ts reads as well: the site has its own calendar.
    #[test]
    fn the_calendar_is_the_one_of_the_site() {
        let dates: Vec<(String, Vec<Event>)> = serde_json::from_str(include_str!("dates.json")).unwrap();
        for (date, mut expected) in dates {
            expected.push(Event::Always);
            expected.sort();
            let mut now = on(&Facts::default(), &day(&date));
            now.sort();
            assert_eq!(now, expected, "{date}");
        }
    }

    #[test]
    fn what_plays_means_what_it_has_always_meant() {
        for playback in [Playback::None, Playback::Playing, Playback::Paused] {
            for medium in [Medium::Sound, Medium::Video] {
                for fullscreen in [false, true] {
                    let media = Media { playback, medium, fullscreen };
                    let now: Vec<Event> =
                        on(&Facts { media, ..Facts::default() }, &day("2027-07-07")).into_iter().filter(|event| *event != Event::Always && *event != Event::Summer).collect();
                    assert_eq!(now, media.events(), "{media:?}");
                }
            }
        }
    }

    #[test]
    fn the_rest_follow_their_facts() {
        let all = Facts { drive: true, online: false, airpods: Some(true), focus: Some(true), screenshot: Some(true), ..Facts::default() };
        assert_eq!(on(&all, &day("2027-07-07")), [Event::Always, Event::Summer, Event::AirpodsConnected, Event::Focus, Event::Offline, Event::Drive, Event::Screenshot]);
        assert_eq!(on(&Facts::default(), &day("2027-07-07")), [Event::Always, Event::Summer]);
    }

    #[test]
    fn the_sign_says_goodbye_in_green() {
        let text = DEFAULTS.iter().find(|(event, _)| *event == Event::Offline).unwrap().1;
        let (with, without) = (Facts::default(), Facts { online: false, ..Facts::default() });
        let at = |uptime| Clock { uptime, ..Clock::default() };
        let look = |look: Option<&str>| Order::Look { thing: "wifi".to_owned(), look: look.map(str::to_owned) };
        let mut script = Script::load(text, &with, &at(0.)).unwrap();
        let mut step = |facts, t| (script.see(facts, &at(t)).unwrap(), script.orders());
        assert_eq!(step(&with, 1.), (false, vec![]));
        assert_eq!(step(&without, 2.), (true, vec![look(Some("off"))]));
        assert_eq!(step(&with, 10.), (true, vec![look(Some("back"))]));
        assert_eq!(step(&with, 11.), (true, vec![]));
        assert_eq!(step(&with, 11.2), (false, vec![look(None)]));
        // Gone again while it is still green.
        step(&without, 20.);
        step(&with, 21.);
        assert_eq!(step(&without, 21.5), (true, vec![look(Some("off"))]));
        assert_eq!(step(&without, 23.), (true, vec![]));
        // It was out before the app began.
        assert_eq!(Script::load(text, &without, &at(0.)).unwrap().orders(), [look(Some("off"))]);
    }

    #[test]
    fn each_event_has_one_and_its_name() {
        for (event, text) in DEFAULTS {
            let id = TriggerId::from(event);
            assert_eq!(DEFAULTS.iter().filter(|(other, _)| *other == event).count(), 1, "{id}");
            assert!(!Script::load(text, &Facts::default(), &Clock::default()).unwrap().name().is_empty());
        }
    }
}
