// Chromium Resource Timing counts completed same-origin responses. The timing ends
// at the visible-page assertion; the request totals also include subsequent settling.
import {performance} from 'node:perf_hooks';

export async function measureScreen(page, label, open, ready) {
  await page.evaluate(() => {
    performance.setResourceTimingBufferSize(2000);
    performance.clearResourceTimings();
  });
  const started = performance.now();
  await open();
  await ready();
  const visibleMs = Math.round(performance.now() - started);
  await page.waitForLoadState('networkidle');
  const counts = await page.evaluate(() => {
    const requests = performance.getEntriesByType('resource').filter(entry => new URL(entry.name).origin === location.origin);
    const scripts = requests.filter(entry => new URL(entry.name).pathname.endsWith('.js'));
    const sum = entries => entries.reduce((total, entry) => total + entry.transferSize, 0);
    return {
      pathname: location.pathname,
      apiResponses: requests.filter(entry => new URL(entry.name).pathname.startsWith('/api/v1/')).length,
      resourceTransferBytes: sum(requests),
      jsTransferBytes: sum(scripts),
    };
  });
  console.log('Routing measurement ' + JSON.stringify({label, visibleMs, ...counts}));
}
