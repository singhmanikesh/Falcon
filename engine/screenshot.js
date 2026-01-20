async function capture(page, host) {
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
        finalURL: page.url(),
        status,
        title
      };
    } catch {
      return null;
    }
  }

  let result = await tryVisit(`https://${host}`);
  if (!result) {
    result = await tryVisit(`http://${host}`);
  }

  if (!result) {
    return { ok: false, error: 'Connection failed' };
  }

  const safeName = result.finalURL
    .replace(/^https?:\/\//, '')
    .replace(/[\/:?&=]/g, '_');

  const screenshotPath = `screenshots/${safeName}.png`;

  await page.screenshot({
    path: screenshotPath,
    fullPage: true
  });

  return {
    ok: true,
    ...result,
    screenshot: screenshotPath
  };
}

module.exports = { capture };
