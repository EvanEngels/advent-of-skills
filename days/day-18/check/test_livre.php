<?php

// Day 18 tests: attack the participant's LivreDor, on an in-memory SQLite database.
declare(strict_types=1);

final class Echec extends Exception {}

set_error_handler(static function (int $n, string $message, string $f, int $l): bool {
    if (!(error_reporting() & $n)) {
        return false;
    }
    throw new ErrorException($message, 0, $n, $f, $l);
});

function verifie(bool $ok, string $probleme): void
{
    if (!$ok) {
        throw new Echec($probleme);
    }
}

function base(): PDO
{
    return new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
}

function v(mixed $x): string
{
    return json_encode($x, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR);
}

/** The page as a browser would read it. */
function page(string $html): DOMXPath
{
    $doc = new DOMDocument();
    $avant = libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="UTF-8"><html><body>' . $html . '</body></html>');
    libxml_clear_errors();
    libxml_use_internal_errors($avant);
    return new DOMXPath($doc);
}

function sansCode(DOMXPath $x, string $attaque, string $html): void
{
    $dangereux = $x->query('//script | //img | //svg | //iframe | //b | //*[@*[starts-with(name(), "on")]]');
    verifie($dangereux->length === 0, "Avec $attaque, la page contient une vraie balise ou un attribut injecté :\n  " . trim($html));
}

$tests = [
    'l\'usage normal marche toujours' => function (): void {
        $l = new LivreDor(base());
        verifie($l->inscrire('Pim', 'secret') === true, 'inscrire un nouveau pseudo doit renvoyer true');
        verifie($l->inscrire('Pim', 'autre') === false, 'inscrire un pseudo déjà pris doit renvoyer false');
        verifie($l->connecter('Pim', 'secret') === true, 'connecter avec le bon mot de passe doit renvoyer true');
        verifie($l->connecter('Pim', 'autre') === false, 'connecter avec un mauvais mot de passe doit renvoyer false');
        verifie($l->connecter('Inconnu', 'secret') === false, 'connecter un pseudo inconnu doit renvoyer false');
        $l->publier('Pim', 'Vive Noël', 'https://example.com/pim');
        $l->publier('Pam', 'Vive la neige');
        $r = $l->chercher('Vive');
        $voulu = [['pseudo' => 'Pim', 'message' => 'Vive Noël'], ['pseudo' => 'Pam', 'message' => 'Vive la neige']];
        verifie($r === $voulu, 'chercher("Vive") : ' . v($r) . "\nattendu : " . v($voulu));
        $x = page($l->afficher());
        verifie($x->query('//article')->length === 2, 'afficher() doit donner un <article> par message');
        verifie($x->evaluate('string(//article[1]/h2)') === 'Pim' && $x->evaluate('string(//article[1]/p)') === 'Vive Noël',
            'chaque <article> contient <h2>pseudo</h2><p>message</p>');
        verifie($x->evaluate('string(//article[1]/a/@href)') === 'https://example.com/pim', 'le lien vers le site a disparu');
        verifie($x->query('//article[2]/a')->length === 0, 'pas de lien quand il n\'y a pas de site');
    },
    'injection SQL : se connecter sans mot de passe' => function (): void {
        $l = new LivreDor(base());
        $l->inscrire('admin', 'tres-secret');
        foreach ([["admin' --", 'x'], ['admin', "' OR '1'='1"], ["' OR 1=1 --", ''], ["x' UNION SELECT 'x' --", 'x'], ["x' UNION SELECT '" . password_hash('x', PASSWORD_BCRYPT) . "' --", 'x']] as [$p, $m]) {
            try {
                $entre = $l->connecter($p, $m);
            } catch (PDOException $e) {
                throw new Echec('connecter(' . v($p) . ', ' . v($m) . ") casse la requête SQL : {$e->getMessage()}");
            }
            verifie($entre === false, 'Piraté : connecter(' . v($p) . ', ' . v($m) . ') renvoie true');
        }
    },
    'injection SQL : lire ou casser la base par un message' => function (): void {
        $db = base();
        $l = new LivreDor($db);
        try {
            verifie($l->inscrire("L'Étoile", "l'as") && $l->connecter("L'Étoile", "l'as"), 'un pseudo avec une apostrophe doit marcher');
            $l->publier("L'Étoile", "J'aime l'hiver", "https://example.com/l'hiver");
            $l->publier('Pirate', "x', ''), ('admin', 'faux message', '') --");
            $n = (int) $db->query('SELECT COUNT(*) FROM messages')->fetchColumn();
            verifie($n === 2, "Piraté : 2 messages publiés, mais $n dans la base");
            verifie(count($l->chercher("l'hiver")) === 1, 'chercher("l\'hiver") doit trouver le message');
            $r = $l->chercher("zzz' UNION SELECT pseudo, mot_de_passe FROM lutins --");
            verifie($r === [], 'Piraté : chercher() a renvoyé la table des lutins : ' . v($r));
        } catch (PDOException $e) {
            throw new Echec("Une apostrophe casse la requête SQL : {$e->getMessage()}");
        }
    },
    'chercher : % et _ sont des caractères comme les autres' => function (): void {
        $l = new LivreDor(base());
        foreach (['100% laine', 'rien du tout', 'nom_de_code', 'nomXdeXcode', 'un \\ antislash'] as $m) {
            $l->publier('Pim', $m);
        }
        foreach (['%' => ['100% laine'], 'nom_de' => ['nom_de_code'], '\\' => ['un \\ antislash']] as $terme => $voulu) {
            $r = array_column($l->chercher((string) $terme), 'message');
            verifie($r === $voulu, 'chercher(' . v($terme) . ') : ' . v($r) . ', il fallait ' . v($voulu));
        }
    },
    'les mots de passe sont hachés, avec un sel' => function (): void {
        $db = base();
        $l = new LivreDor($db);
        $l->inscrire('Pim', 'pain d\'épices');
        $l->inscrire('Pam', 'pain d\'épices');
        [$a, $b] = $db->query('SELECT mot_de_passe FROM lutins ORDER BY pseudo')->fetchAll(PDO::FETCH_COLUMN);
        verifie(!str_contains($a, 'pain'), 'Le mot de passe est en clair dans la base : ' . v($a));
        verifie($a !== $b, 'Deux lutins avec le même mot de passe ont le même hachage : il manque un sel.');
        verifie((password_get_info($a)['algo'] ?? null) !== null, 'Ce hachage n\'est pas fait pour les mots de passe (' . v($a) . ') : regarde password_hash().');
        verifie($l->connecter('Pim', 'pain d\'épices'), 'le bon mot de passe ne marche plus');
        verifie(!$l->connecter('Pim', $a), 'Piraté : on se connecte avec le hachage lui-même');
    },
    'XSS : un message ou un pseudo qui contient du HTML' => function (): void {
        foreach (['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '</p><b onclick="x()">clic</b>', '3 < 5 & "deux" > \'un\'', '&lt;déjà&gt;'] as $brut) {
            $l = new LivreDor(base());
            $l->publier($brut, $brut);
            $html = $l->afficher();
            $x = page($html);
            sansCode($x, v($brut), $html);
            foreach (['h2', 'p'] as $balise) {
                $lu = $x->evaluate("string(//article/$balise)");
                verifie($lu === $brut, "Le texte " . v($brut) . " s'affiche " . v($lu) . " dans <$balise> : le visiteur doit lire exactement ce qui a été écrit.");
            }
            verifie($l->chercher($brut)[0]['message'] === $brut, 'La base doit garder le message tel quel : on échappe à l\'affichage, pas à l\'enregistrement.');
        }
    },
    'XSS : le lien vers le site' => function (): void {
        foreach (['javascript:alert(1)', 'JavaScript:alert(1)', ' javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', "java\nscript:alert(1)", 'x javascript:https://a.fr'] as $site) {
            $l = new LivreDor(base());
            $l->publier('Pirate', 'coucou', $site);
            $x = page($l->afficher());
            verifie($x->query('//a')->length === 0, 'Le site ' . v($site) . ' ne doit pas devenir un lien : seuls http:// et https:// sont permis.');
        }
        $l = new LivreDor(base());
        $site = 'https://example.com/?a=1&b=2" onmouseover="alert(1)';
        $l->publier('Pirate', 'coucou', $site);
        $html = $l->afficher();
        $x = page($html);
        sansCode($x, 'un guillemet dans le site', $html);
        $href = $x->evaluate('string(//a/@href)');
        verifie($x->query('//a')->length === 0 || $href === $site, 'Le lien pointe vers ' . v($href));
        $l = new LivreDor(base());
        $l->publier('Pim', 'coucou', 'https://example.com/?a=1&copy=2');
        verifie(page($l->afficher())->evaluate('string(//a/@href)') === 'https://example.com/?a=1&copy=2', 'un lien https avec un & doit rester intact');
    },
    'CSRF : un jeton imprévisible, propre à chaque session' => function (): void {
        $l = new LivreDor(base());
        $a = $b = [];
        mt_srand(42);
        $ja = $l->jeton($a);
        mt_srand(42);
        $jb = $l->jeton($b);
        verifie($ja !== $jb, 'Le jeton est prévisible : même graine de mt_rand, même jeton. Utilise un générateur sûr (random_bytes).');
        verifie(strlen($ja) >= 32, 'Le jeton ' . v($ja) . ' est trop court : au moins 32 caractères.');
        verifie($l->jeton($a) === $ja, 'Deux appels dans la même session doivent donner le même jeton.');
        verifie($l->jetonValide($a, $ja) === true, 'Le bon jeton doit être accepté.');
        verifie($l->jetonValide($a, $jb) === false, 'Le jeton d\'une autre session est accepté.');
        verifie($l->jetonValide($a, null) === false && $l->jetonValide($a, '') === false, 'Un formulaire sans jeton est accepté.');
        verifie($l->jetonValide([], null) === false && $l->jetonValide([], '') === false, 'Une session sans jeton accepte un formulaire sans jeton.');
        verifie($l->jetonValide(['jeton' => '0e12345'], '0e99999') === false, '« 0e12345 » et « 0e99999 » sont jugés égaux : c\'est le piège de ==. Compare avec hash_equals.');
    },
];

$bilan = ['pass' => 0, 'fail' => 0, 'skipped' => 0];
$juge = function (string $nom, callable $test) use (&$bilan): bool {
    ob_start();
    $probleme = null;
    try {
        $test();
    } catch (Echec $e) {
        $probleme = $e->getMessage();
    } catch (Throwable $e) {
        $probleme = get_class($e) . ' : ' . $e->getMessage() . ' (' . basename($e->getFile()) . ', ligne ' . $e->getLine() . ')';
    }
    ob_end_clean();
    $bilan[$probleme === null ? 'pass' : 'fail']++;
    echo $probleme === null ? '✔ ' : '✖ ', $nom, "\n";
    foreach ($probleme === null ? [] : explode("\n", $probleme) as $ligne) {
        echo '  ', $ligne, "\n";
    }
    return $probleme === null;
};
$charge = $juge('LivreDor.php se charge et définit LivreDor', function () use ($argv): void {
    $f = realpath($argv[1]) . '/LivreDor.php';
    verifie(is_file($f), 'fichier LivreDor.php introuvable');
    require $f;
    verifie(class_exists('LivreDor', false), 'pas de classe LivreDor');
    foreach (['inscrire', 'connecter', 'publier', 'chercher', 'afficher', 'jeton', 'jetonValide'] as $m) {
        verifie(method_exists('LivreDor', $m), "pas de méthode $m()");
    }
});
foreach ($tests as $nom => $test) {
    if ($charge) {
        $juge($nom, $test);
    } else {
        $bilan['skipped']++;
        echo "﹣ $nom # SKIP LivreDor.php ne se charge pas\n";
    }
}
echo 'ℹ tests ', count($tests) + 1, "\n";
foreach ($bilan as $k => $n) {
    echo "ℹ $k $n\n";
}
exit($bilan['fail'] + $bilan['skipped'] > 0 ? 1 : 0);
