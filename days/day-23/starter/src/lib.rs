//! Jour 23 — la mémoire du Père Noël. Les règles exactes sont dans le README.

use std::borrow::Borrow;
use std::hash::Hash;
use std::marker::PhantomData;

pub struct Cache<K, V> {
    capacite: usize,
    // TODO : à toi de choisir comment ranger les entrées, puis d'enlever ce PhantomData.
    _entrees: PhantomData<(K, V)>,
}

impl<K: Hash + Eq + Clone, V> Cache<K, V> {
    /// Un cache vide, qui garde au plus `capacite` entrées.
    pub fn new(capacite: usize) -> Self {
        Cache { capacite, _entrees: PhantomData }
    }

    /// Le nombre d'entrées.
    pub fn taille(&self) -> usize {
        todo!("taille, au plus {}", self.capacite)
    }

    /// La valeur de cette clé, qui devient la plus récente.
    pub fn lire<Q: Hash + Eq + ?Sized>(&mut self, _cle: &Q) -> Option<&V>
    where
        K: Borrow<Q>,
    {
        todo!("lire")
    }

    /// La valeur de cette clé, sans changer l'ordre.
    pub fn regarder<Q: Hash + Eq + ?Sized>(&self, _cle: &Q) -> Option<&V>
    where
        K: Borrow<Q>,
    {
        todo!("regarder")
    }

    /// Ajoute ou remplace une entrée, et rend celle qui quitte le cache.
    pub fn inserer(&mut self, _cle: K, _valeur: V) -> Option<(K, V)> {
        todo!("inserer")
    }

    /// Enlève une entrée, et rend sa valeur.
    pub fn retirer<Q: Hash + Eq + ?Sized>(&mut self, _cle: &Q) -> Option<V>
    where
        K: Borrow<Q>,
    {
        todo!("retirer")
    }

    /// Les clés, de la plus récente à la plus ancienne.
    pub fn cles(&self) -> Vec<&K> {
        todo!("cles")
    }
}
