type Server = { fetch(request: Request): Promise<Response> };

/**
 * The app and the server under one address. Cloudflare answers for the app's files itself and never runs this for them.
 * What is for the server goes straight to it inside Cloudflare, so a browser needs no permission first and nothing crosses the internet twice.
 */
export default { fetch: (request: Request, env: { SERVER: Server }) => env.SERVER.fetch(request) };
