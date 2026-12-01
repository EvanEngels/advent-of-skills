const http = require('node:http');
http.createServer((req, res) => {
  if (req.url === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<h1>Jour 1</h1>');
}).listen(process.env.PORT);
