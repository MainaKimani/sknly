import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { isDemo, passToBlendy, port } from './server/backend';
import { demo } from './server/demo';

const app = express();
const angularApp = new AngularNodeAppEngine();

if (isDemo()) {
  // Not the real shop, so search engines should not find it.
  app.use((_, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex');
    next();
  });
  app.use('/api', demo);
} else {
  app.use(['/api', '/media'], passToBlendy);
}

// Their names stay the same when the photos change.
app.use(
  '/assets/product_images',
  express.static(join(import.meta.dirname, '../browser/assets/product_images'), { maxAge: '5m' }),
);
app.use(
  express.static(join(import.meta.dirname, '../browser'), {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  app.listen(port(), (error) => {
    if (error) throw error;
    console.log(`The store is on http://localhost:${port()}`);
  });
}

/** For the Angular CLI, when developing and building. */
export const reqHandler = createNodeRequestHandler(app);
