const express = require('express');
const path = require('path');
const { chromium } = require('playwright');

const { Queue } = require('./engine/queue');
const { capture } = require('./engine/screenshot');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/screenshots', express.static(path.join(__dirname, 'screenshots')));

// SSE
let clients = [];

app.get('/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  clients.push(res);

  req.on('close', () => {
    clients = clients.filter(c => c !== res);
  });
});

function sendEvent(data) {
  clients.forEach(c => {
    c.write(`data: ${JSON.stringify(data)}\n\n`);
  });
}

// Browser + queue
const queue = new Queue(10);
let browser, context;

(async () => {
  browser = await chromium.launch({ headless: true });
  context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 800 }
  });
})();

app.post('/scan', async (req, res) => {
  const urls = req.body.urls || [];
  res.json({ started: true });

  for (const raw of urls) {
    const host = raw
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    queue.run(async () => {
      const page = await context.newPage();
      try {
        const result = await capture(page, host);

        if (!result.ok) {
          sendEvent({
            url: host,
            status: 'ERROR',
            title: result.error
          });
        } else {
          sendEvent({
            url: result.finalURL,
            status: result.status,
            title: result.title,
            screenshot: result.screenshot
          });
        }
      } catch {
        sendEvent({
          url: host,
          status: 'ERROR',
          title: 'Unhandled error'
        });
      } finally {
        await page.close();
      }
    });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Falcon running at http://localhost:${PORT}`);
});
