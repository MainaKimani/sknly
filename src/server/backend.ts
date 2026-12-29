import type { Request, Response } from 'express';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';

try {
  process.loadEnvFile();
} catch {
  // Without a .env the values come from the server's own environment.
}

function needed(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name}. See .env.example.`);
  return value;
}

/** Read when used, as the build loads this file without them. */
export const blendyUrl = () => needed('BLENDY_URL').replace(/\/$/, '');
export const storeId = () => needed('STORE_ID');

/**
 * Passes a request on to Blendy, saying which business it is about, so that
 * browsers only ever talk to the store's own address.
 */
export function passToBlendy(req: Request, res: Response): void {
  const url = new URL(blendyUrl() + req.originalUrl);
  const via = [req.headers['x-forwarded-for'], req.socket.remoteAddress].filter(Boolean).join(', ');
  const send = url.protocol === 'https:' ? httpsRequest : httpRequest;
  const passed = send(
    url,
    {
      method: req.method,
      headers: {
        ...req.headers,
        host: url.host,
        'x-forwarded-for': via,
        'x-organization': storeId(),
      },
    },
    (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
    },
  );
  passed.on('error', (error) => {
    // Nobody is waiting any more.
    if (res.destroyed) return;
    if (res.headersSent) res.destroy();
    else res.status(502).json({ detail: 'The shop does not answer. Try again soon.' });
    console.error('Blendy did not answer:', error.message);
  });
  res.on('close', () => passed.destroy());
  req.pipe(passed);
}
