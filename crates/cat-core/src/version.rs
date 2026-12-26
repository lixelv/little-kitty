use std::time::Duration;

/// `1.2.3` and nothing else: it goes into an address and a path.
fn parts(version: &str) -> Option<[u32; 3]> {
    let mut parts = version.split('.').map(|part| part.bytes().all(|b| b.is_ascii_digit()).then(|| part.parse().ok()).flatten());
    let three = [parts.next()??, parts.next()??, parts.next()??];
    parts.next().is_none().then_some(three)
}

/// The version behind the address of a release, if it is newer than this one.
pub fn newer(address: &str, current: &str) -> Option<String> {
    let version = address.trim().rsplit_once("/tag/v")?.1;
    (parts(version)? > parts(current)?).then(|| version.to_owned())
}

const EVERY: Duration = Duration::from_secs(6 * 60 * 60);
const FIRST: Duration = Duration::from_secs(5);
const LONGEST: Duration = Duration::from_secs(8 * 60 * 60);

/// How long to wait before GitHub is asked again. The app starts with the system, often before the network does.
#[derive(Default)]
pub struct Retry {
    failed: u32,
}

impl Retry {
    pub fn after(&mut self, answered: bool) -> Duration {
        if answered {
            self.failed = 0;
            return EVERY;
        }
        let wait = FIRST.saturating_mul(2u32.saturating_pow(self.failed)).min(LONGEST);
        self.failed = self.failed.saturating_add(1);
        wait
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(version: &str) -> Option<String> {
        newer(&format!("https://github.com/lixelv/little-kitty/releases/tag/v{version}\n"), "0.9.1")
    }

    #[test]
    fn only_a_newer_version_is_offered() {
        for version in ["0.9.2", "0.10.0", "1.0.0"] {
            assert_eq!(at(version).as_deref(), Some(version));
        }
        for version in ["0.9.1", "0.9.0", "0.8.12"] {
            assert_eq!(at(version), None);
        }
    }

    #[test]
    fn what_is_not_a_version_is_not_offered() {
        for version in ["", "1.0", "1.0.0.0", "1.0.0-beta", "1.0.+1", "1.0.0/../x", "1..0"] {
            assert_eq!(at(version), None, "{version}");
        }
        // There are no releases yet.
        assert_eq!(newer("https://github.com/lixelv/little-kitty/releases", "0.1.0"), None);
        assert_eq!(newer("", "0.1.0"), None);
    }

    fn waits(retry: &mut Retry, answers: &[bool]) -> Vec<u64> {
        answers.iter().map(|&answered| retry.after(answered).as_secs()).collect()
    }

    #[test]
    fn no_answer_is_asked_again_twice_as_late_each_time() {
        let mut retry = Retry::default();
        assert_eq!(waits(&mut retry, &[false; 15]), [5, 10, 20, 40, 80, 160, 320, 640, 1280, 2560, 5120, 10240, 20480, 28800, 28800]);
        // However long there is no network.
        for _ in 0..100 {
            assert_eq!(retry.after(false).as_secs(), 8 * 60 * 60);
        }
    }

    #[test]
    fn an_answer_starts_it_over() {
        assert_eq!(waits(&mut Retry::default(), &[true, false, false, true, false]), [21600, 5, 10, 21600, 5]);
    }
}
