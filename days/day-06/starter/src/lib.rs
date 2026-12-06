//! Jour 6 — le message codé des lutins.
//!
//! Écris chiffrer et dechiffrer : les règles exactes sont dans le README du jour.
//!
//! Pour décoder le message du Père Noël :  cargo run -q -- dechiffrer <CLE> < message.txt
//! Pour lancer tes propres tests :         cargo test
//! Pour lancer les tests du jour :         ./scripts/check.sh 6 <ton-login>

/// Chiffre `texte` avec la `cle` : chaque lettre de A à Z avance selon la lettre de clé suivante.
/// Renvoie `Err` avec un message si la clé est invalide.
pub fn chiffrer(texte: &str, cle: &str) -> Result<String, String> {
    // TODO : décaler chaque lettre selon la clé, en suivant les règles du README.
    let _ = cle;
    Ok(texte.to_string())
}

/// L'inverse de `chiffrer` : chaque lettre recule au lieu d'avancer.
pub fn dechiffrer(texte: &str, cle: &str) -> Result<String, String> {
    // TODO : l'opération inverse.
    let _ = cle;
    Ok(texte.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    // L'exemple du README. Lance `cargo test`, puis ajoute tes propres cas ici.
    #[test]
    fn exemple_du_readme() {
        assert_eq!(chiffrer("Joyeux Noël !", "SAPIN").unwrap(), "Bonmhp Ndët !");
    }
}
