// @vitest-environment node
import express from 'express';
import { createServer, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { passToBlendy } from './backend';

const listen = (server: Server) =>
  new Promise<string>((done) =>
    server.listen(0, () => done(`http://localhost:${(server.address() as AddressInfo).port}`)),
  );

it('passes requests on, always for this store', async () => {
  const seen: unknown[] = [];
  const blendy = createServer((req, res) => {
    let body = '';
    req.on('data', (part) => (body += part));
    req.on('end', () => {
      seen.push(req.method, req.url, req.headers['x-organization'], body);
      res.writeHead(201, { 'x-from': 'blendy' }).end('ok');
    });
  });
  process.env['BLENDY_URL'] = await listen(blendy);
  process.env['STORE_ID'] = 'mine';
  const store = createServer(express().use(['/api', '/media'], passToBlendy));
  const answer = await fetch((await listen(store)) + '/api/sales/?a=1', {
    method: 'POST',
    headers: { 'X-Organization': 'another' },
    body: 'order',
  });
  expect([answer.status, answer.headers.get('x-from'), await answer.text()]).toEqual([
    ...[201, 'blendy', 'ok'],
  ]);
  expect(seen).toEqual(['POST', '/api/sales/?a=1', 'mine', 'order']);
  blendy.close();
  store.close();
});

it('says so when Blendy does not answer', async () => {
  process.env['BLENDY_URL'] = 'http://localhost:1';
  const store = createServer(express().use('/api', passToBlendy));
  expect((await fetch((await listen(store)) + '/api/x')).status).toBe(502);
  store.close();
});
