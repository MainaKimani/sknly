import { FetchBackend, HttpBackend, HttpRequest } from '@angular/common/http';
import { ApplicationConfig, inject, Injectable, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { blendyUrl, storeId } from '../server/backend';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

/** While rendering a page, asks Blendy directly and not through the store's own address. */
@Injectable()
class ServerBackend implements HttpBackend {
  private fetch = inject(FetchBackend);

  handle(request: HttpRequest<unknown>) {
    const { pathname, search } = new URL(request.url, 'http://store');
    return this.fetch.handle(
      request.clone({
        url: blendyUrl() + pathname + search,
        setHeaders: { 'X-Organization': storeId() },
      }),
    );
  }
}

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: HttpBackend, useClass: ServerBackend },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
