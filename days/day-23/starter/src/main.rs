// Pour essayer : cargo run
use memoire::Cache;

fn main() {
    let mut cache = Cache::new(2);
    cache.inserer("Zoé", "un train");
    cache.inserer("Malo", "une toupie");
    println!("Zoé veut {:?}", cache.lire("Zoé"));
    println!("Sort du cache : {:?}", cache.inserer("Inès", "un ours"));
    println!("Dans le cache : {:?}", cache.cles());
}
