import { HttpClient, HttpResourceRequest } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';
import { Page, photosFor, pictureUrl, Product } from './catalogue';

/** Finds a photo to stand for a group of products. */
@Injectable({ providedIn: 'root' })
export class Pictures {
  private http = inject(HttpClient);

  /** The main photo of the first one. Null if there is none, or it could not be asked. */
  first({ url, params }: HttpResourceRequest): Observable<string | null> {
    return this.http.get<Page<Product>>(url, { params: { ...params, page_size: 1 } }).pipe(
      map(({ results: [product] }) => {
        const photo = product && photosFor(product, null)[0];
        return photo ? pictureUrl(photo.image) : null;
      }),
      catchError(() => of(null)),
    );
  }
}
