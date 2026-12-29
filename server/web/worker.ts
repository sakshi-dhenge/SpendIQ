type Fetcher = { fetch(request: Request): Promise<Response> };

/**
 * The app and the server under one address. Cloudflare answers for the app's files itself and never runs this for them.
 * What is for the server goes straight to it inside Cloudflare, so a browser needs no permission first and nothing crosses the internet twice.
 */
export default {
  async fetch(request: Request, env: { SERVER: Fetcher; ASSETS: Fetcher }) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/v1/') || pathname === '/health') return env.SERVER.fetch(request);
    // Just after a publish a place can still lack a new file. Given the page instead, a browser would keep it as that file for a year.
    if (/\.[a-z0-9]+$/i.test(pathname)) return new Response('Not here', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    // A page opened by its own address, such as /calendar, is the app too.
    return env.ASSETS.fetch(new Request(new URL('/', request.url), request));
  },
};
