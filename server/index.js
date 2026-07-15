import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3456;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

const srv = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost:' + PORT);

  if (url.pathname === '/api/chart' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', async () => {
      try {
        const input = JSON.parse(body);
        const { generateChart, detectPatterns } = await import('../lib/index.ts');
        const chart = generateChart(input);
        const patterns = detectPatterns(chart);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          mingGongBranch: chart.mingGongBranch,
          wuxingJuName: chart.wuxingJuName,
          currentAge: chart.currentAge,
          palaces: chart.palaces.map(p => ({
            name: p.name, branch: p.branch,
            stars: p.stars.map(s => ({ name: s.name, type: s.type, siHua: s.siHua, brightness: s.brightness })),
            isMingGong: p.isMingGong, isCurrentDaXian: p.isCurrentDaXian,
          })),
          daXians: (chart.daXians || []).map(d => ({
            startAge: d.startAge, endAge: d.endAge, palaceName: d.palaceName,
          })),
          patterns: patterns.map(p => ({
            name: p.name, level: p.level, description: p.description,
          })),
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  const filePath = url.pathname === '/' ? '/index.html' : url.pathname;
  try {
    const content = fs.readFileSync(path.join(process.cwd(), filePath));
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not Found');
  }
});

srv.listen(PORT, () => console.log('布衣神相 Web: http://localhost:' + PORT));
