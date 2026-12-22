// Keep only a fixed route label and status. URLs and payloads can contain private data.
export function observeCatalog(page) {
  const requests = new Map();
  function start(request) {
    if (!['document', 'xhr', 'fetch'].includes(request.resourceType())) return;
    const path = new URL(request.url()).pathname;
    const route = /\/mobile-phones\/?$/.test(path) ? 'mobile-phones'
      : request.resourceType() === 'document' ? 'document' : 'other-api';
    requests.set(request, { route, status: 'pending' });
  }
  function responseReceived(response) {
    const row = requests.get(response.request());
    if (row) row.status = response.status();
  }
  function failed(request) {
    const row = requests.get(request);
    if (row) row.status = 'failed';
  }
  page.on('request', start);
  page.on('response', responseReceived);
  page.on('requestfailed', failed);
  return () => {
    page.off('request', start);
    page.off('response', responseReceived);
    page.off('requestfailed', failed);
    return [...requests.values()];
  };
}
