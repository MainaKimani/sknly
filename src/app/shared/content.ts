import { InjectionToken } from '@angular/core';

export interface Link {
  label: string;
  /** A path in the store, or WhatsApp with this message. */
  to: string | { whatsapp: string };
}

/** Products gathered under a name, at /collections/<slug>. */
export interface Collection {
  slug: string;
  name: string;
  text?: string;
  from: 'new' | 'best-sellers' | { tag: string };
}

/** The home page is a list of these. Most fill themselves from Blendy. */
export type Section =
  | {
      type: 'rail';
      heading: string;
      text: string;
      button: Link;
      /** The category it hangs, by name, and the SKUs that go first. */
      category: string;
      first: string[];
    }
  /** Pictures are SKUs, by the category's name. Others show their newest product. */
  | { type: 'categories'; heading: string; pictures: Record<string, string> }
  | { type: 'products'; heading: string; collection: string }
  | { type: 'collections'; heading: string; text: string; collections: string[] }
  | { type: 'feature'; id: string; heading: string; text: string; button: Link }
  | { type: 'visit'; heading: string; text: string };

export type SectionOf<T extends Section['type']> = Extract<Section, { type: T }>;

/** What a business says in its own words. Later this comes from its settings in Blendy. */
export interface Content {
  name: string;
  description: string;
  menu: { label: string; path: string; fragment?: string }[];
  social: { label: string; url: string }[];
  collections: Collection[];
  home: Section[];
}

export const CONTENT = new InjectionToken<Content>('the words and pictures of the store');
