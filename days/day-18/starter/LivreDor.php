<?php

declare(strict_types=1);

/**
 * Jour 18 — le livre d'or de l'atelier, codé par Lutin Naïf.
 * Tout marche… et tout est piraté. À toi de le réparer, sans changer le nom ni la signature des méthodes.
 */
final class LivreDor
{
    public function __construct(private PDO $db)
    {
        $db->exec('CREATE TABLE IF NOT EXISTS lutins (pseudo TEXT PRIMARY KEY, mot_de_passe TEXT NOT NULL)');
        $db->exec('CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, pseudo TEXT, message TEXT, site TEXT)');
    }

    /** Crée un compte. Renvoie false si le pseudo est déjà pris. */
    public function inscrire(string $pseudo, string $motDePasse): bool
    {
        if ($this->db->query("SELECT 1 FROM lutins WHERE pseudo = '$pseudo'")->fetchColumn() !== false) {
            return false;
        }
        $this->db->exec("INSERT INTO lutins VALUES ('$pseudo', '$motDePasse')");
        return true;
    }

    /** Vrai si le pseudo existe et que le mot de passe est le bon. */
    public function connecter(string $pseudo, string $motDePasse): bool
    {
        $sql = "SELECT 1 FROM lutins WHERE pseudo = '$pseudo' AND mot_de_passe = '$motDePasse'";
        return $this->db->query($sql)->fetchColumn() !== false;
    }

    /** Ajoute un message au livre d'or. */
    public function publier(string $pseudo, string $message, string $site = ''): void
    {
        $this->db->exec("INSERT INTO messages (pseudo, message, site) VALUES ('$pseudo', '$message', '$site')");
    }

    /** Les messages qui contiennent le terme, du plus ancien au plus récent : [['pseudo' => …, 'message' => …], …]. */
    public function chercher(string $terme): array
    {
        $sql = "SELECT pseudo, message FROM messages WHERE message LIKE '%$terme%' ORDER BY id";
        return $this->db->query($sql)->fetchAll(PDO::FETCH_ASSOC);
    }

    /** La page du livre d'or, en HTML : un <article> par message. */
    public function afficher(): string
    {
        $html = '';
        foreach ($this->db->query('SELECT pseudo, message, site FROM messages ORDER BY id') as $m) {
            $html .= "<article><h2>{$m['pseudo']}</h2><p>{$m['message']}</p>";
            if ($m['site'] !== '') {
                $html .= "<a href=\"{$m['site']}\">Son site</a>";
            }
            $html .= "</article>\n";
        }
        return $html;
    }

    /** Le jeton anti-CSRF de cette session, créé au premier appel. */
    public function jeton(array &$session): string
    {
        return $session['jeton'] ??= (string) mt_rand();
    }

    /** Vrai si le jeton reçu avec le formulaire est celui de la session. */
    public function jetonValide(array $session, ?string $recu): bool
    {
        return ($session['jeton'] ?? null) == $recu;
    }
}
