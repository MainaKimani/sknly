import { HttpResourceRequest } from '@angular/common/http';
import { Collection } from './content';

type Params = Record<string, string | number>;

/** What to ask Blendy for, to show a collection. */
export function collectionRequest({ from }: Collection, params: Params): HttpResourceRequest {
  if (from === 'best-sellers') return { url: '/api/products/best-sellers/', params };
  // Newest first is how Blendy lists products anyway.
  if (from === 'new') return { url: '/api/products/', params };
  return { url: '/api/products/', params: { ...params, tag: from.tag } };
}
