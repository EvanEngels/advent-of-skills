const http = require('node:http');

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT) || 3000;

const server = http.createServer((req, res) => {

    const url = new URL(req.url, `http://${req.headers.host}`);
    const path = url.pathname;

    if (path === '/' && req.method === 'GET') {
        res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
        res.end('<h1>Jour 1</h1><img src="image.jpg" alt="Description de limage">');
    } else if (path === '/health' && req.method === 'GET') {
        res.writeHead(200, {'Content-Type': 'text/plain; charset=utf-8'});
        res.end('ok');
    } else if (path === '/api/hello' && req.method === 'GET') {
        const name = url.searchParams.get('name');
        res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8'});
        if (name) {
            res.end(JSON.stringify({ "message": `Hello ${name}!`}));
        } else {
            res.end(JSON.stringify({ "message": "Hello world!" }));
        }
    } else if ((path === '/' || path === '/health' || path === '/api/hello') && req.method !== 'GET') {
        res.writeHead(405, {'Content-Type': 'text/plain; charset=utf-8', 'Allow': 'GET'});
        res.end('Erreur 405');
        return;
    } else {
        res.writeHead(404, {'Content-Type': 'application/json; charset=utf-8'});
        res.end(JSON.stringify({ "error": "Not found" }));
    }
});

server.listen(port, host, () => {
    console.log(`Server en écoute sur http://${host}:${port}`);
});