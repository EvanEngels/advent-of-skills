//! Day 6 tests: link the participant's library (src/lib.rs) and compare chiffrer/dechiffrer with the
//! reference rules below.
//!
//! run.sh builds this file with the `lib` feature, linked to the participant's crate. When that crate
//! doesn't build, it builds it without the feature and runs `checker --build-failed <kind> <errors>`,
//! which reports the failure in the same format. The random messages change on every run
//! (SEED=<n> replays a run), so a function tuned for the fixed examples can't pass.

use std::io::Write;
use std::process::exit;
use std::sync::{Mutex, OnceLock};

const LOAD_TEST: &str = "src/lib.rs compile, avec chiffrer et dechiffrer";
const TESTS: [&str; 10] = [
    "chiffrer décale chaque lettre selon la clé",
    "l'alphabet boucle : après Z, on repart à A",
    "les majuscules et les minuscules sont conservées",
    "la clé ignore la casse : NOEL, noel et NoEl donnent le même résultat",
    "seules les lettres font avancer la clé",
    "accents, emojis et chiffres sont recopiés tels quels",
    "dechiffrer retrouve le message d'origine",
    "une clé vide ou invalide renvoie Err",
    "un message de 500 Ko est chiffré en moins de 3 s",
    "100 messages aléatoires, chiffrés puis déchiffrés",
];

type Outcome = Result<(), String>;

/// Where the report goes. run.sh hands it file descriptor 3 (CHECK_REPORT_FD=3) and sends stdout
/// and stderr to /dev/null, so a println! left in the participant's code doesn't flood the report.
static OUT: OnceLock<Mutex<Box<dyn Write + Send>>> = OnceLock::new();

fn report_output() -> Box<dyn Write + Send> {
    #[cfg(unix)]
    if std::env::var("CHECK_REPORT_FD").as_deref() == Ok("3") {
        use std::os::fd::FromRawFd;
        // SAFETY: run.sh opens fd 3 for us, and nothing else in this process uses it.
        return Box::new(unsafe { std::fs::File::from_raw_fd(3) });
    }
    Box::new(std::io::stdout())
}

fn say(line: &str) {
    let mut out = OUT.get_or_init(|| Mutex::new(report_output())).lock().unwrap_or_else(|e| e.into_inner());
    let _ = writeln!(out, "{line}");
    let _ = out.flush();
}

#[derive(Default)]
struct Report {
    passed: usize,
    failed: usize,
    skipped: usize,
}

impl Report {
    fn record(&mut self, name: &str, outcome: Outcome) {
        match outcome {
            Ok(()) => {
                self.passed += 1;
                say(&format!("✔ {name}"));
            }
            Err(details) => {
                self.failed += 1;
                say(&format!("✖ {name}"));
                for line in details.lines() {
                    say(&format!("  {line}"));
                }
            }
        }
    }

    fn skip(&mut self, name: &str, reason: &str) {
        self.skipped += 1;
        say(&format!("﹣ {name} # SKIP {reason}"));
    }

    fn finish(self) -> i32 {
        say(&format!("ℹ tests {}", self.passed + self.failed + self.skipped));
        say(&format!("ℹ pass {}", self.passed));
        say(&format!("ℹ fail {}", self.failed));
        say(&format!("ℹ skipped {}", self.skipped));
        if self.failed > 0 || self.skipped > 0 { 1 } else { 0 }
    }
}

/// The compiler's errors, one line each, with paths shortened to src/… (at most 15 lines).
fn compiler_errors(raw: &str) -> String {
    let mut lines: Vec<String> = raw
        .lines()
        .filter(|l| l.contains("error") && !l.contains("could not compile"))
        .map(|l| match l.find("src/") {
            Some(i) => l[i..].to_string(),
            None => l.find("error").map_or(l, |i| &l[i..]).to_string(),
        })
        .collect();
    lines.dedup();
    if lines.len() > 15 {
        let more = lines.len() - 15;
        lines.truncate(15);
        lines.push(format!("… et {more} autre(s) erreur(s) : lance `cargo build` pour tout voir."));
    }
    lines.iter().map(|l| format!("  {l}")).collect::<Vec<_>>().join("\n")
}

fn build_failure(kind: &str, errors: &str) -> String {
    match kind {
        "absent" => "fichier src/lib.rs introuvable. Pars du dossier starter/ : ta bibliothèque doit être dans src/lib.rs.".to_string(),
        "compile" => format!("src/lib.rs ne compile pas :\n{}", compiler_errors(errors)),
        _ => format!(
            "src/lib.rs compile, mais les tests n'y trouvent pas les fonctions attendues. Il faut exactement :\n  \
             pub fn chiffrer(texte: &str, cle: &str) -> Result<String, String>\n  \
             pub fn dechiffrer(texte: &str, cle: &str) -> Result<String, String>\nErreurs du compilateur :\n{}",
            compiler_errors(errors)
        ),
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let mut report = Report::default();
    if args.get(1).map(String::as_str) == Some("--build-failed") {
        let kind = args.get(2).map_or("compile", String::as_str);
        let errors = args.get(3).and_then(|p| std::fs::read_to_string(p).ok()).unwrap_or_default();
        report.record(LOAD_TEST, Err(build_failure(kind, &errors)));
        let reason = if kind == "absent" { "src/lib.rs introuvable" } else { "src/lib.rs ne compile pas" };
        for name in TESTS {
            report.skip(name, reason);
        }
        exit(report.finish());
    }
    #[cfg(feature = "lib")]
    {
        report.record(LOAD_TEST, Ok(()));
        real::run(&mut report);
        exit(report.finish());
    }
    #[cfg(not(feature = "lib"))]
    {
        eprintln!("checker built without the participant's library: use --build-failed");
        exit(2);
    }
}

#[cfg(feature = "lib")]
mod real {
    use super::{Outcome, Report, TESTS};
    use std::cell::RefCell;
    use std::sync::mpsc;
    use std::thread;
    use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

    // A mismatch here is reported as « les tests n'y trouvent pas les fonctions attendues ».
    type Cipher = fn(&str, &str) -> Result<String, String>;
    const CHIFFRER: Cipher = lutins::chiffrer;
    const DECHIFFRER: Cipher = lutins::dechiffrer;

    const CALL_LIMIT: Duration = Duration::from_secs(5);
    const LONG_MESSAGE_BYTES: usize = 500 * 1024;
    const LONG_MESSAGE_LIMIT: Duration = Duration::from_secs(3);
    const RANDOM_MESSAGES: usize = 100;

    // ---------- the reference rules ----------

    #[derive(Clone, Copy)]
    enum Sens {
        Chiffrer,
        Dechiffrer,
    }

    impl Sens {
        fn name(self) -> &'static str {
            match self {
                Sens::Chiffrer => "chiffrer",
                Sens::Dechiffrer => "dechiffrer",
            }
        }
        fn function(self) -> Cipher {
            match self {
                Sens::Chiffrer => CHIFFRER,
                Sens::Dechiffrer => DECHIFFRER,
            }
        }
    }

    /// Only ASCII letters move, forward (chiffrer) or backward (dechiffrer) by the next key letter
    /// (A/a = 0 … Z/z = 25), keeping their case. Anything else is copied and doesn't use the key.
    /// None for an invalid key: empty, or anything but ASCII letters.
    fn reference(texte: &str, cle: &str, sens: Sens) -> Option<String> {
        if cle.is_empty() || !cle.chars().all(|c| c.is_ascii_alphabetic()) {
            return None;
        }
        let shifts: Vec<i32> = cle.bytes().map(|b| i32::from(b.to_ascii_uppercase() - b'A')).collect();
        let sign = match sens {
            Sens::Chiffrer => 1,
            Sens::Dechiffrer => -1,
        };
        let mut i = 0;
        let mut out = String::with_capacity(texte.len());
        for c in texte.chars() {
            if c.is_ascii_alphabetic() {
                let base = if c.is_ascii_uppercase() { b'A' } else { b'a' };
                let v = (i32::from(c as u8 - base) + sign * shifts[i % shifts.len()]).rem_euclid(26);
                out.push(char::from(base + v as u8));
                i += 1;
            } else {
                out.push(c);
            }
        }
        Some(out)
    }

    // ---------- calling the participant's code ----------

    thread_local! {
        static PANIC_AT: RefCell<Option<String>> = const { RefCell::new(None) };
    }

    fn install_panic_hook() {
        std::panic::set_hook(Box::new(|info| {
            let at = info.location().map(|l| {
                let file = l.file();
                let file = file.find("src/").map_or(file, |i| &file[i..]);
                format!("{file}, ligne {}", l.line())
            });
            PANIC_AT.with(|p| *p.borrow_mut() = at);
        }));
    }

    fn excerpt(s: &str, max: usize) -> String {
        if s.chars().count() <= max {
            format!("{s:?}")
        } else {
            let head: String = s.chars().take(max).collect();
            format!("{head:?}…")
        }
    }

    fn show_call(sens: Sens, texte: &str, cle: &str) -> String {
        format!("{}({}, {:?})", sens.name(), excerpt(texte, 40), cle)
    }

    /// Calls the participant's function in its own thread: a panic becomes a readable failure, and
    /// an endless loop a timeout (the thread is left behind, the process exits at the end).
    fn call(sens: Sens, texte: &str, cle: &str, limit: Duration) -> Result<Result<String, String>, String> {
        let (tx, rx) = mpsc::channel();
        let (t, k, f) = (texte.to_owned(), cle.to_owned(), sens.function());
        thread::spawn(move || {
            let result = std::panic::catch_unwind(|| f(&t, &k)).map_err(|payload| {
                let msg = payload
                    .downcast_ref::<&str>()
                    .map(|s| s.to_string())
                    .or_else(|| payload.downcast_ref::<String>().cloned())
                    .unwrap_or_else(|| "panic".to_string());
                match PANIC_AT.with(|p| p.borrow_mut().take()) {
                    Some(at) => format!("{msg} ({at})"),
                    None => msg,
                }
            });
            let _ = tx.send(result);
        });
        match rx.recv_timeout(limit) {
            Ok(Ok(value)) => Ok(value),
            Ok(Err(panic)) => Err(format!("{} a planté : {panic}.", show_call(sens, texte, cle))),
            Err(mpsc::RecvTimeoutError::Timeout) => Err(format!(
                "{} ne s'est pas terminé en {} s (boucle infinie ?).",
                show_call(sens, texte, cle),
                limit.as_secs()
            )),
            Err(mpsc::RecvTimeoutError::Disconnected) => Err(format!("{} a planté.", show_call(sens, texte, cle))),
        }
    }

    /// Where two strings first differ, with a few characters around it.
    fn mismatch(label: &str, texte: &str, got: &str, want: &str) -> String {
        if got.chars().count() <= 60 && want.chars().count() <= 60 {
            return format!("{label} : obtenu {got:?}, attendu {want:?}.");
        }
        let (g, w, t): (Vec<char>, Vec<char>, Vec<char>) =
            (got.chars().collect(), want.chars().collect(), texte.chars().collect());
        let at = g.iter().zip(&w).position(|(a, b)| a != b).unwrap_or(g.len().min(w.len()));
        let around = |v: &[char]| -> String {
            let start = at.saturating_sub(15).min(v.len());
            let end = (at + 25).min(v.len());
            format!("{:?}", v[start..end].iter().collect::<String>())
        };
        let mut out = format!("{label} : première différence au caractère n°{at}.");
        if g.len() != w.len() {
            out += &format!("\n  Le résultat fait {} caractères, attendu {}.", g.len(), w.len());
        }
        out += &format!("\n  Texte :   {}\n  Obtenu :  {}\n  Attendu : {}", around(&t), around(&g), around(&w));
        out
    }

    fn expect(sens: Sens, texte: &str, cle: &str) -> Outcome {
        expect_labelled(sens, texte, cle, &show_call(sens, texte, cle))
    }

    fn expect_labelled(sens: Sens, texte: &str, cle: &str, label: &str) -> Outcome {
        let want = reference(texte, cle, sens).expect("valid key");
        match call(sens, texte, cle, CALL_LIMIT)? {
            Ok(got) if got == want => Ok(()),
            Ok(got) => Err(mismatch(label, texte, &got, &want)),
            Err(e) => Err(format!("{label} a renvoyé Err({e:?}), alors que la clé {cle:?} est valide.")),
        }
    }

    // ---------- random messages ----------

    /// SplitMix64: small, fast, and the same sequence on every machine for a given seed.
    struct Rng(u64);

    impl Rng {
        fn next(&mut self) -> u64 {
            self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
            let mut z = self.0;
            z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
            z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
            z ^ (z >> 31)
        }
        fn below(&mut self, n: usize) -> usize {
            (self.next() % n as u64) as usize
        }
        fn pick<'a>(&mut self, items: &[&'a str]) -> &'a str {
            items[self.below(items.len())]
        }
    }

    const WORDS: &[&str] = &[
        "neige", "sapin", "étoile", "lutin", "renne", "cadeau", "bûche", "guirlande", "Noël", "hiver",
        "traîneau", "flocon", "cœur", "garçon", "zèbre", "zut", "xylophone", "yack", "quiz", "abc", "xyz",
        "ÉTÉ", "Père", "à", "où", "chocolat", "décembre", "minuit", "lettre", "joyeux", "hotte", "zz",
        "🎄", "🎁", "❄️", "🦌", "✨", "24", "2026", "Ω", "ßa",
    ];
    const SEPARATORS: &[&str] = &[
        " ", " ", " ", " ", ", ", ". ", " ! ", " ? ", "\n", "\n\n", " : ", "'", "-", "\t", " « ", " » ",
    ];

    fn random_word(rng: &mut Rng) -> String {
        let word = rng.pick(WORDS);
        match rng.below(4) {
            0 => word.to_uppercase(),
            1 => {
                let mut chars = word.chars();
                chars.next().map_or(String::new(), |c| c.to_uppercase().chain(chars).collect())
            }
            _ => word.to_string(),
        }
    }

    fn random_message(rng: &mut Rng) -> String {
        let n = 5 + rng.below(55);
        let mut words: Vec<String> = (0..n).map(|_| random_word(rng)).collect();
        // Forced in every message: an accented letter followed by letters, an emoji, capitals, a Z.
        for forced in ["étoile", "🎄", "ZUT", "zèbre"] {
            let at = rng.below(words.len() + 1);
            words.insert(at, forced.to_string());
        }
        let mut out = String::new();
        for (i, w) in words.iter().enumerate() {
            if i > 0 {
                out += rng.pick(SEPARATORS);
            }
            out += w;
        }
        out
    }

    fn random_key(rng: &mut Rng) -> String {
        let len = 1 + rng.below(12);
        (0..len)
            .map(|_| {
                let c = (b'a' + rng.below(26) as u8) as char;
                if rng.below(2) == 0 { c.to_ascii_uppercase() } else { c }
            })
            .collect()
    }

    // ---------- tests ----------

    fn t_shift(_: &mut Ctx) -> Outcome {
        for (texte, cle) in [("CADEAU", "BAC"), ("AAAAAA", "ABC"), ("HIVER", "B"), ("NEIGE", "A")] {
            expect(Sens::Chiffrer, texte, cle)?;
        }
        Ok(())
    }

    fn t_wrap(_: &mut Ctx) -> Outcome {
        for (texte, cle) in [("XYZ", "D"), ("xyz", "D"), ("ZEBRE", "Z")] {
            expect(Sens::Chiffrer, texte, cle)?;
        }
        Ok(())
    }

    fn t_case(_: &mut Ctx) -> Outcome {
        for (texte, cle) in [("Sapin", "BAC"), ("gUIRLANDE", "BAC"), ("NoEl", "AB")] {
            expect(Sens::Chiffrer, texte, cle)?;
        }
        Ok(())
    }

    fn t_key_case(_: &mut Ctx) -> Outcome {
        for texte in ["Joyeux", "TRAINEAU"] {
            for cle in ["NOEL", "noel", "NoEl", "nOeL"] {
                expect(Sens::Chiffrer, texte, cle)?;
                expect(Sens::Dechiffrer, texte, cle)?;
            }
        }
        Ok(())
    }

    fn t_only_letters(_: &mut Ctx) -> Outcome {
        for (texte, cle) in [
            ("A A A", "BC"),
            ("A, A. A !", "BC"),
            ("24 RENNES\n12 LUTINS", "CLE"),
            ("Le 24, a minuit : RDV au sapin.", "NOEL"),
        ] {
            expect(Sens::Chiffrer, texte, cle)?;
        }
        Ok(())
    }

    fn t_others(_: &mut Ctx) -> Outcome {
        for (texte, cle) in [
            ("Noël à minuit 🎄", "CLE"),
            ("ÉTÉ été", "B"),
            ("ça va, garçon ?", "BC"),
            ("❄️ 2026 ✨ ok", "B"),
        ] {
            expect(Sens::Chiffrer, texte, cle)?;
        }
        Ok(())
    }

    fn t_decrypt(_: &mut Ctx) -> Outcome {
        for (texte, cle) in [("DAFFAW", "BAC"), ("ABC", "D"), ("Bonmhp", "SAPIN")] {
            expect(Sens::Dechiffrer, texte, cle)?;
        }
        for (texte, cle) in [("Joyeux Noël à tous !", "SAPIN"), ("Rendez-vous à 23 h 59, quai 3.", "LUTIN")] {
            let secret = reference(texte, cle, Sens::Chiffrer).expect("valid key");
            expect(Sens::Dechiffrer, &secret, cle)?;
        }
        Ok(())
    }

    fn t_invalid_key(_: &mut Ctx) -> Outcome {
        let texte = "Joyeux Noël";
        for (cle, why) in [
            ("", "clé vide"),
            ("NOËL", "lettre accentuée"),
            ("PÈRE", "lettre accentuée"),
            ("SAPIN2", "chiffre"),
            ("LU-TIN", "tiret"),
            ("PERE NOEL", "espace"),
            (" ", "espace seul"),
        ] {
            for sens in [Sens::Chiffrer, Sens::Dechiffrer] {
                match call(sens, texte, cle, CALL_LIMIT)? {
                    Err(msg) if !msg.trim().is_empty() => {}
                    Err(_) => {
                        return Err(format!(
                            "{} a renvoyé Err avec un message vide : explique le problème dans le message.",
                            show_call(sens, texte, cle)
                        ))
                    }
                    Ok(got) => {
                        return Err(format!(
                            "{} devait renvoyer Err ({why}), il a renvoyé Ok({}).",
                            show_call(sens, texte, cle),
                            excerpt(&got, 40)
                        ))
                    }
                }
            }
        }
        Ok(())
    }

    fn t_long(ctx: &mut Ctx) -> Outcome {
        let mut rng = Rng(ctx.seed ^ 0xD06);
        let mut texte = String::with_capacity(LONG_MESSAGE_BYTES + 64);
        while texte.len() < LONG_MESSAGE_BYTES {
            texte += &random_word(&mut rng);
            texte += rng.pick(SEPARATORS);
        }
        let cle = "TraineauDuPereNoel";
        let start = Instant::now();
        let label = format!("chiffrer(message de {} Ko, {cle:?})", texte.len() / 1024);
        let got = match call(Sens::Chiffrer, &texte, cle, LONG_MESSAGE_LIMIT) {
            Ok(Ok(got)) => got,
            Ok(Err(e)) => return Err(format!("{label} a renvoyé Err({e:?}), alors que la clé est valide.")),
            Err(e) if e.contains("ne s'est pas terminé") => {
                return Err(format!(
                    "{label} n'a pas fini en {} s.\n\
                     Une opération qui reparcourt le texte depuis le début pour chaque caractère \
                     (chars().nth(i), format! de tout le résultat…) rend le calcul quadratique.",
                    LONG_MESSAGE_LIMIT.as_secs()
                ))
            }
            Err(e) => return Err(e),
        };
        let elapsed = start.elapsed();
        if elapsed > LONG_MESSAGE_LIMIT {
            return Err(format!("{label} a pris {:.1} s, la limite est {} s.", elapsed.as_secs_f64(), LONG_MESSAGE_LIMIT.as_secs()));
        }
        let (n_got, n_want) = (got.chars().count(), texte.chars().count());
        if n_got != n_want {
            return Err(format!("{label} : le résultat fait {n_got} caractères, attendu {n_want} (un par caractère du texte)."));
        }
        Ok(())
    }

    fn t_random(ctx: &mut Ctx) -> Outcome {
        let seed = ctx.seed;
        let mut rng = Rng(seed);
        let replay = |err: String| {
            format!("{err}\n(graine {seed} : SEED={seed} ./scripts/check.sh 6 <ton-login> --native rejoue ces messages)")
        };
        for i in 1..=RANDOM_MESSAGES {
            let texte = random_message(&mut rng);
            let cle = random_key(&mut rng);
            let secret = reference(&texte, &cle, Sens::Chiffrer).expect("valid key");
            let label = format!("message aléatoire n°{i}, chiffrer(texte, {cle:?})");
            expect_labelled(Sens::Chiffrer, &texte, &cle, &label).map_err(replay)?;
            let label = format!("message aléatoire n°{i}, dechiffrer(texte chiffré, {cle:?})");
            expect_labelled(Sens::Dechiffrer, &secret, &cle, &label).map_err(replay)?;
        }
        Ok(())
    }

    struct Ctx {
        seed: u64,
    }

    pub fn run(report: &mut Report) {
        install_panic_hook();
        let seed = std::env::var("SEED")
            .ok()
            .and_then(|s| s.trim().parse::<u64>().ok())
            .unwrap_or_else(|| {
                let nanos = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_nanos() as u64);
                (nanos ^ u64::from(std::process::id()).rotate_left(32)) % 1_000_000_000
            });
        let mut ctx = Ctx { seed };
        let tests: [fn(&mut Ctx) -> Outcome; 10] = [
            t_shift, t_wrap, t_case, t_key_case, t_only_letters, t_others, t_decrypt, t_invalid_key, t_long, t_random,
        ];
        for (name, test) in TESTS.iter().zip(tests) {
            report.record(name, test(&mut ctx));
        }
    }
}
