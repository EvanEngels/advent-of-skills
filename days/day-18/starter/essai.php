<?php
// Pour essayer : php essai.php
require __DIR__ . '/LivreDor.php';

$db = new PDO('sqlite::memory:');
$livre = new LivreDor($db);
$livre->inscrire('Pimprenelle', 'sucre d orge');
$livre->publier('Pimprenelle', 'Vive Noël !', 'https://example.com');
$livre->publier('Pirate', '<script>alert("piraté")</script>');

echo 'Pirate connecté sans mot de passe : ', $livre->connecter("Pimprenelle' --", 'x') ? 'OUI' : 'non', PHP_EOL;
echo $livre->afficher();
