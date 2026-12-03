const http = require('node:http');

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT) || 3000;

const server = http.createServer((req, res) => {

  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;

  if (path === '/'  && req.method === 'GET') {
    res.writeHead(200, {'Content-Type': 'text/html'});
    res.end('<h1>Jour 1</h1>');
  } else if (path === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
  } else if (path === '/api/hello' && req.method === 'GET') {
    const name = url.searchParams.get('name');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    if (name)
      res.end(JSON.stringify({ "message": `Hello ${name}!`}));
    else
      res.end(JSON.stringify({ "message": `Hello world!`}));
  } else if (path === '/' && req.method !== 'GET') {
    res.writeHead(405, {'Content-Type': 'text/plain', 'Allow': 'GET'});
    res.end('Error: 405');
  } else if (path === '/health' && req.method !== 'GET') {
    res.writeHead(405, {'Content-Type': 'text/plain', 'Allow': 'GET'});
    res.end('Error: 405');
  } else if (path === '/api/hello' && req.method !== 'GET') {
    res.writeHead(405, {'Content-Type': 'text/plain', 'Allow': 'GET'});
    res.end('Error: 405');
  }
  else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ "error": "Not found" }));
  }
})

server.listen(port, host, () => {
  console.log(`Listening on http://${host}:${port}`);
});
