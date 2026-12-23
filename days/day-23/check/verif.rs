// Day 23 tests. Without argument: runs every test in its own process. With a number: runs that test.
use memoire::Cache;
use std::alloc::{GlobalAlloc, Layout, System};
use std::cell::Cell;
use std::fmt::Debug;
use std::process::{exit, Command, Stdio};
use std::rc::Rc;
use std::sync::atomic::{AtomicUsize, Ordering::Relaxed};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

struct Compteur;
static OCTETS: AtomicUsize = AtomicUsize::new(0);
unsafe impl GlobalAlloc for Compteur {
    unsafe fn alloc(&self, l: Layout) -> *mut u8 {
        OCTETS.fetch_add(l.size(), Relaxed);
        System.alloc(l)
    }
    unsafe fn dealloc(&self, p: *mut u8, l: Layout) {
        OCTETS.fetch_sub(l.size(), Relaxed);
        System.dealloc(p, l)
    }
}
#[global_allocator]
static ALLOCATEUR: Compteur = Compteur;

type Resultat = Result<(), String>;

fn egal<T: PartialEq + Debug>(quoi: &str, obtenu: T, voulu: T) -> Resultat {
    if obtenu == voulu {
        return Ok(());
    }
    Err(format!("{quoi}\n  obtenu  : {obtenu:?}\n  attendu : {voulu:?}"))
}

fn abc() -> Cache<char, i32> {
    let mut c = Cache::new(3);
    for (k, v) in [('a', 1), ('b', 2), ('c', 3)] {
        c.inserer(k, v);
    }
    c
}

fn base() -> Resultat {
    let mut c = Cache::new(2);
    egal("taille() d'un cache neuf", c.taille(), 0)?;
    egal("inserer('a', 1) dans un cache vide", c.inserer('a', 1), None)?;
    egal("lire(&'a')", c.lire(&'a'), Some(&1))?;
    egal("lire(&'z'), jamais inséré", c.lire(&'z'), None)?;
    egal("taille()", c.taille(), 1)
}

fn eviction() -> Resultat {
    let mut c = abc();
    egal("a, b, c insérés dans un cache de 3 : cles()", c.cles(), vec![&'c', &'b', &'a'])?;
    egal("puis inserer('d', 4) : 'a' est le plus ancien, il sort", c.inserer('d', 4), Some(('a', 1)))?;
    egal("lire(&'a') après sa sortie", c.lire(&'a'), None)?;
    egal("cles()", c.cles(), vec![&'d', &'c', &'b'])?;
    egal("taille()", c.taille(), 3)
}

fn lecture() -> Resultat {
    let mut c = abc();
    c.lire(&'a');
    egal("a, b, c insérés, puis lire(&'a') : cles()", c.cles(), vec![&'a', &'c', &'b'])?;
    egal("inserer('d', 4) : 'b' est maintenant le plus ancien", c.inserer('d', 4), Some(('b', 2)))?;
    c.lire(&'a');
    c.lire(&'a');
    egal("lire deux fois 'a', au milieu puis en tête : cles()", c.cles(), vec![&'a', &'d', &'c'])
}

fn regard() -> Resultat {
    let c = abc();
    egal("regarder(&'a')", c.regarder(&'a'), Some(&1))?;
    egal("regarder(&'z')", c.regarder(&'z'), None)?;
    egal("cles() après regarder(&'a') : l'ordre ne change pas", c.cles(), vec![&'c', &'b', &'a'])
}

fn remplacement() -> Resultat {
    let mut c = abc();
    egal("inserer('a', 10), alors que 'a' vaut 1", c.inserer('a', 10), Some(('a', 1)))?;
    egal("taille() : une clé remplacée ne compte pas deux fois", c.taille(), 3)?;
    egal("cles() : la clé remplacée devient la plus récente", c.cles(), vec![&'a', &'c', &'b'])?;
    egal("regarder(&'a')", c.regarder(&'a'), Some(&10))
}

fn retrait() -> Resultat {
    for (cle, valeur, reste) in [('a', 1, ['c', 'b']), ('b', 2, ['c', 'a']), ('c', 3, ['b', 'a'])] {
        let mut c = abc();
        egal(&format!("retirer(&{cle:?})"), c.retirer(&cle), Some(valeur))?;
        egal(&format!("retirer(&{cle:?}) une deuxième fois"), c.retirer(&cle), None)?;
        egal(&format!("cles() après retirer(&{cle:?})"), c.cles(), reste.iter().collect())?;
        egal("inserer('d', 4) : une place est libre, rien ne sort", c.inserer('d', 4), None)?;
        egal("inserer('e', 5) : le plus ancien sort", c.inserer('e', 5).map(|p| p.0), Some(reste[1]))?;
    }
    Ok(())
}

fn petits() -> Resultat {
    let mut c = Cache::new(1);
    egal("capacité 1 : inserer('a', 1)", c.inserer('a', 1), None)?;
    egal("capacité 1 : inserer('b', 2)", c.inserer('b', 2), Some(('a', 1)))?;
    egal("capacité 1 : retirer(&'b')", c.retirer(&'b'), Some(2))?;
    egal("capacité 1 : cles()", c.cles(), vec![])?;
    let mut c = Cache::new(0);
    egal("capacité 0 : inserer('a', 1) rend la paire tout de suite", c.inserer('a', 1), Some(('a', 1)))?;
    egal("capacité 0 : lire(&'a')", c.lire(&'a'), None)?;
    egal("capacité 0 : taille()", c.taille(), 0)
}

/// Not Clone, not Debug, and it knows how many of its kind are alive.
struct Cadeau(Rc<Cell<i32>>);
impl Cadeau {
    fn new(vivants: &Rc<Cell<i32>>) -> Self {
        vivants.set(vivants.get() + 1);
        Cadeau(vivants.clone())
    }
}
impl Drop for Cadeau {
    fn drop(&mut self) {
        self.0.set(self.0.get() - 1);
    }
}

fn generique() -> Resultat {
    // String keys, looked up with a &str: no allocation just to read.
    let mut c: Cache<String, Vec<u8>> = Cache::new(2);
    c.inserer("ours".to_string(), vec![1]);
    egal("lire(\"ours\") sur un Cache<String, _>", c.lire("ours"), Some(&vec![1]))?;
    egal("regarder(\"train\")", c.regarder("train"), None)?;
    egal("retirer(\"ours\")", c.retirer("ours"), Some(vec![1]))?;

    let vivants = Rc::new(Cell::new(0));
    let mut c = Cache::new(3);
    for i in 0..10 {
        drop(c.inserer(i % 5, Cadeau::new(&vivants)));
        egal("valeurs encore en mémoire, après des insertions", vivants.get(), (i + 1).min(3))?;
    }
    drop(c.retirer(&4));
    egal("valeurs encore en mémoire, après retirer", vivants.get(), 2)?;
    drop(c);
    egal("valeurs encore en mémoire, une fois le cache détruit", vivants.get(), 0)
}

struct Hasard(u64); // SplitMix64
impl Hasard {
    fn sous(&mut self, n: u64) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        (z ^ (z >> 31)) % n
    }
}

fn hasard() -> Resultat {
    let graine = std::env::var("SEED").ok().and_then(|s| s.parse().ok()).unwrap_or_else(|| {
        SystemTime::now().duration_since(UNIX_EPOCH).map_or(1, |d| u64::from(d.subsec_nanos()) % 999_999 + 1)
    });
    let mut h = Hasard(graine);
    for _ in 0..400 {
        let capacite = h.sous(6) as usize;
        let mut c = Cache::new(capacite);
        let mut modele: Vec<(u64, u64)> = Vec::new(); // most recent first
        let mut histoire = vec![format!("new({capacite})")];
        for v in 0..40 {
            let k = h.sous(8);
            let place = modele.iter().position(|p| p.0 == k);
            let ecart = match h.sous(7) {
                0..=2 => {
                    histoire.push(format!("inserer({k}, {v})"));
                    let sort = place.map(|i| modele.remove(i));
                    modele.insert(0, (k, v));
                    let sort = if modele.len() > capacite { modele.pop() } else { sort };
                    egal("ce que rend inserer", c.inserer(k, v), sort)
                }
                3..=4 => {
                    histoire.push(format!("lire({k})"));
                    if let Some(i) = place {
                        let p = modele.remove(i);
                        modele.insert(0, p);
                    }
                    egal("ce que rend lire", c.lire(&k).copied(), place.map(|_| modele[0].1))
                }
                5 => {
                    histoire.push(format!("retirer({k})"));
                    egal("ce que rend retirer", c.retirer(&k), place.map(|i| modele.remove(i).1))
                }
                _ => {
                    histoire.push(format!("regarder({k})"));
                    egal("ce que rend regarder", c.regarder(&k).copied(), place.map(|i| modele[i].1))
                }
            };
            ecart
                .and_then(|_| egal("cles()", c.cles(), modele.iter().map(|p| &p.0).collect()))
                .and_then(|_| egal("taille()", c.taille(), modele.len()))
                .map_err(|e| {
                    let debut = histoire.len().saturating_sub(12);
                    let avant = if debut > 0 { "… " } else { "" };
                    format!("{e}\naprès : {avant}{}\nPour rejouer : SEED={graine} ./scripts/check.sh 23 <ton-login> --native", histoire[debut..].join(", "))
                })?;
        }
    }
    Ok(())
}

fn vitesse() -> Resultat {
    let n = 200_000u64;
    let mut c = Cache::new(n as usize);
    let mut h = Hasard(24);
    for i in 0..n {
        c.inserer(i, i);
    }
    for i in 0..1_000_000 {
        let k = h.sous(n);
        egal("lire", c.lire(&k).copied(), Some(k))?;
        if i % 4 == 0 {
            c.retirer(&k);
            c.inserer(k, k);
        }
    }
    for i in n..3 * n {
        c.inserer(i, i);
    }
    egal("taille()", c.taille(), n as usize)?;
    egal("la clé la plus récente", c.cles().first().copied(), Some(&(3 * n - 1)))
}

fn memoire() -> Resultat {
    let mut c = Cache::new(100);
    let tour = |c: &mut Cache<u64, u64>, n: u64| {
        for i in 0..n {
            c.inserer(i % 150, i);
            c.lire(&(i % 100));
            if i % 3 == 0 {
                c.retirer(&(i % 150));
            }
        }
    };
    tour(&mut c, 10_000);
    let avant = OCTETS.load(Relaxed);
    tour(&mut c, 1_000_000);
    // Reads only: nothing leaves the cache, so nothing gives a lazy queue the occasion to clean up.
    let presentes: Vec<u64> = c.cles().into_iter().copied().collect();
    for i in 0..1_000_000 {
        c.lire(&presentes[i % presentes.len()]);
    }
    let plus = OCTETS.load(Relaxed).saturating_sub(avant);
    if plus > 100_000 {
        return Err(format!("un cache de 100 entrées a grossi de {} Ko en deux millions d'opérations : rien de périmé ne doit s'accumuler", plus / 1000));
    }
    Ok(())
}

const TESTS: [(&str, fn() -> Resultat); 11] = [
    ("insérer, lire, compter", base),
    ("cache plein : le plus ancien sort", eviction),
    ("lire rend une clé récente", lecture),
    ("regarder ne change pas l'ordre", regard),
    ("insérer une clé déjà là la remplace", remplacement),
    ("retirer au début, au milieu et à la fin", retrait),
    ("capacités 1 et 0", petits),
    ("tous les types, et chaque valeur libérée à temps", generique),
    ("400 scénarios aléatoires", hasard),
    ("200 000 entrées, plus d'un million d'opérations", vitesse),
    ("la mémoire ne grossit pas", memoire),
];

fn afficher(nom: &str, r: &Resultat) {
    println!("{} {nom}", if r.is_ok() { "✔" } else { "✖" });
    if let Err(e) = r {
        e.lines().for_each(|l| println!("  {l}"));
    }
}

fn main() {
    if let Some(n) = std::env::args().nth(1) {
        let (nom, test) = TESTS[n.parse::<usize>().unwrap()];
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_secs(15));
            afficher(nom, &Err("pas fini en 15 s : chaque opération doit être en O(1), sans parcourir tout le cache".into()));
            exit(1);
        });
        std::panic::set_hook(Box::new(move |p| {
            let ou = p.location().filter(|l| l.file().contains("memoire")).map_or(String::new(), |l| format!(" (lib.rs, ligne {})", l.line()));
            let m = p.payload().downcast_ref::<&str>().map(|s| s.to_string()).or_else(|| p.payload().downcast_ref::<String>().cloned());
            afficher(nom, &Err(format!("panique{ou} : {}", m.unwrap_or_default())));
            exit(1);
        }));
        let r = test();
        afficher(nom, &r);
        exit(i32::from(r.is_err()));
    }
    println!("✔ le code compile, sans unsafe");
    let mut echecs = 0;
    for (i, (nom, _)) in TESTS.iter().enumerate() {
        let etat = Command::new(std::env::current_exe().unwrap()).arg(i.to_string()).stderr(Stdio::null()).status().unwrap();
        if !etat.success() {
            echecs += 1;
        }
        if etat.code().is_none() {
            afficher(nom, &Err("ton programme s'est arrêté brutalement : une récursion trop profonde ?".into()));
        }
    }
    println!("ℹ tests {}\nℹ pass {}\nℹ fail {echecs}\nℹ skipped 0", TESTS.len() + 1, TESTS.len() + 1 - echecs);
    exit(i32::from(echecs > 0));
}
