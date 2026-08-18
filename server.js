/**
 * SYNTHIA - Local Node.js / Express Server
 * Runs standalone for local dev, Docker, or direct Node deployment.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

// Import serverless functions
const presetsHandler = require('./api/presets');
const synthesizeHandler = require('./api/synthesize');
const statsHandler = require('./api/stats');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // Attach helper parsing for POST bodies
  if (req.method === 'POST' || req.method === 'PUT') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    await new Promise(resolve => req.on('end', resolve));
    try {
      req.body = body ? JSON.parse(body) : {};
    } catch (e) {
      req.body = body;
    }
  }
  req.query = parsedUrl.query;

  // Route API requests
  if (pathname === '/api/presets') {
    return presetsHandler(req, res);
  }
  if (pathname === '/api/synthesize') {
    return synthesizeHandler(req, res);
  }
  if (pathname === '/api/stats') {
    return statsHandler(req, res);
  }

  // Serve static files
  let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
  
  // Prevent directory traversal
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  const extname = String(path.extname(filePath)).toLowerCase();
  const contentType = MIME_TYPES[extname] || 'application/octet-stream';

  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (fallbackErr, fallbackContent) => {
          if (fallbackErr) {
            res.writeHead(404);
            res.end('404 Not Found');
          } else {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8' });
            res.end(fallbackContent, 'utf-8');
          }
        });
      } else {
        res.writeHead(500);
        res.end(`Server Error: ${error.code}`);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, () => {
  console.log(`\n> Synthia Full-Stack Server running at: http://localhost:${PORT}`);
  console.log(`> Node.js API available at: http://localhost:${PORT}/api/presets`);
});
