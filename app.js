const express = require('express');
const path = require('path');
const { chromium } = require('playwright');

const { Queue } = require('./engine/queue');
const { capture } = require('./engine/screenshot');
require('dotenv').config();
const { sendScanCompletedMail } = require('./engine/mailer');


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
  const email = req.body.email;

  res.json({ started: true });

  let remaining = urls.length;
  let stats = {
    total: urls.length,
    success: 0,
    errors: 0
  };

  if (remaining === 0) return;

  for (const raw of urls) {
    const host = raw
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    queue.run(async () => {
      const page = await context.newPage();

      try {
        const result = await capture(page, host);

        if (result.ok) {
          stats.success++;
          sendEvent({
            url: result.finalURL,
            status: result.status,
            title: result.title,
            screenshot: result.screenshot
          });
        } else {
          stats.errors++;
          sendEvent({
            url: host,
            status: 'ERROR',
            title: result.error
          });
        }
      } catch {
        stats.errors++;
        sendEvent({
          url: host,
          status: 'ERROR',
          title: 'Unhandled error'
        });
      } finally {
        await page.close();
        remaining--;

        // ✅ SEND EMAIL ONCE (NON-BLOCKING)
        if (
          remaining === 0 &&
          email?.enabled &&
          email?.address
        ) {
          sendScanCompletedMail({
            to: email.address,
            stats
          }).catch(err =>
            console.error('Email error:', err)
          );
        }
      }
    });
  }
});



app.listen(PORT, () => {
  console.log(`🚀 Falcon running at http://localhost:${PORT}`);
});
