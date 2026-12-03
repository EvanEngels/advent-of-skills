// Serveur de départ pour le jour 2. Tu peux le remplacer par ton server.js du jour 1.
const http = require('node:http');

const port = Number(process.env.PORT) || 3000;

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (req.method === 'GET' && pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('ok');
    return;
  }
  if (req.method === 'GET' && pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><meta charset="utf-8"><h1>Jour 2 : servi depuis un conteneur</h1>');
    return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(port, () => {
  console.log(`Listening on port ${port}`);
});

const shutdown = (signal) => {
  console.log(`${signal} reçu : arrêt du serveur...`);
  server.close(() => {
    console.log('Connexions fermées. Arrêt complet.');
    process.exit(0);
  })

  setTimeout(() => {
    console.error('Arrêt forcé après délai.');
    process.exit(1);
  }, 8000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
