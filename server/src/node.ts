import { serve } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { createApp } from './app.ts';
import { forwardedIp, memoryLimit } from './limit.ts';
import { listen, sockets } from './listen.ts';
import { readSettings } from './settings.ts';

const settings = readSettings(process.env);
const app = createApp({
  settings,
  listen: listen(settings.apiKey),
  allow: memoryLimit(settings.ratePerMinute),
  clientIp: (c) => forwardedIp(c.req.header('x-forwarded-for'), settings.trustedProxies) ?? getConnInfo(c).remote.address ?? 'unknown',
});

const server = serve({ fetch: app.fetch, websocket: sockets(), port: Number(process.env.PORT || 8787) }, ({ port }) =>
  console.log(`SpendIQ server on http://localhost:${port} (${settings.mode})`),
);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
