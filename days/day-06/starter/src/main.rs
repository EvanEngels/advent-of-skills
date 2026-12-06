//! La ligne de commande, déjà écrite : elle lit l'entrée standard et appelle TES fonctions
//! chiffrer et dechiffrer (dans src/lib.rs). Tu n'as pas besoin de modifier ce fichier.
//!
//!   cargo run -q -- dechiffrer <CLE> < message.txt
//!   echo "Joyeux Noël !" | cargo run -q -- chiffrer SAPIN

use std::io::{self, Read};
use std::process::ExitCode;

const USAGE: &str = "Usage : cargo run -q -- chiffrer|dechiffrer <CLE> < fichier.txt";

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let [mode, cle] = args.as_slice() else {
        eprintln!("{USAGE}");
        return ExitCode::from(2);
    };
    let mut texte = String::new();
    if let Err(err) = io::stdin().read_to_string(&mut texte) {
        eprintln!("Impossible de lire l'entrée standard : {err}");
        return ExitCode::FAILURE;
    }
    let resultat = match mode.as_str() {
        "chiffrer" => lutins::chiffrer(&texte, cle),
        "dechiffrer" => lutins::dechiffrer(&texte, cle),
        _ => {
            eprintln!("Mode inconnu : {mode}\n{USAGE}");
            return ExitCode::from(2);
        }
    };
    match resultat {
        Ok(sortie) => {
            print!("{sortie}");
            ExitCode::SUCCESS
        }
        Err(message) => {
            eprintln!("Erreur : {message}");
            ExitCode::FAILURE
        }
    }
}
