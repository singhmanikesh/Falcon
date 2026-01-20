const { chromium } = require('playwright');

async function probeURL(rawHost) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 800 }
  });

  const page = await context.newPage();

  async function tryVisit(url) {
    try {
      const response = await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: 5000
      });

      if (!response) return null;

      const status = response.status();
      const title = await page.title();

      return {
        ok: true,
        finalURL: page.url(),
        status,
        title
      };
    } catch (e) {
      return null;
    }
  }

  let result = await tryVisit(`https://${rawHost}`);

  // fallback ONLY if no response (network/TLS failure)
  if (!result) {
    result = await tryVisit(`http://${rawHost}`);
  }

  await browser.close();

  if (!result) {
    return {
      ok: false,
      error: 'Connection failed'
    };
  }

  return result;
}

module.exports = { probeURL };
