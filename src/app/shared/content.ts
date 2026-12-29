import { InjectionToken } from '@angular/core';

export interface Link {
  label: string;
  /** A path in the store, as "/salon#book", or WhatsApp with this message. */
  to: string | { whatsapp: string };
}

/** Products gathered under a name, at /collections/<slug>. */
export interface Collection {
  slug: string;
  name: string;
  text?: string;
  from: 'new' | 'best-sellers' | { tag: string };
}

/** One picture of the slider, with what it says and where it leads. */
export interface Slide {
  heading: string;
  text: string;
  button: Link;
  /** The SKU whose photo it shows, or the path of a picture of its own, as "/campaign/eid.jpg". */
  photo: string;
  /** The colour behind it: that of the wall in the photo, so that the two run together. */
  wall: string;
  /**
   * Without this a person is shown down to the skirt. "whole" shows all of the photo,
   * and "cut-out" also takes away a white background.
   */
  fit?: 'whole' | 'cut-out';
}

/** The home page is a list of these. Most fill themselves from Blendy. */
export type Section =
  | { type: 'hero'; label: string; slides: Slide[] }
  /** The art is the path of a drawing, for the side of the section. */
  | {
      type: 'services';
      heading: string;
      text: string;
      /** Those of this category in Blendy, by its name. */
      category: string;
      /** The page with the form to book them. */
      page: string;
      /** More about each, by its SKU. */
      about?: Record<string, { text: string; includes: string[]; note: string }>;
      art?: string;
      more?: Link;
    }
  /** The message is for WhatsApp, after "Hello SKNLY, ". */
  | { type: 'booking'; heading: string; text: string; category: string; message: string }
  /** A note is small print under the steps. */
  | {
      type: 'steps';
      heading: string;
      steps: { heading: string; text: string }[];
      note?: string;
    }
  /** Pictures are SKUs, by the category's name, in the order to show them. */
  | { type: 'categories'; heading: string; pictures: Record<string, string> }
  | { type: 'products'; heading: string; collection: string }
  | { type: 'collections'; heading: string; text: string; collections: string[] }
  | { type: 'feature'; id: string; heading: string; text: string; button: Link }
  | { type: 'visit'; heading: string; text: string };

export type SectionOf<T extends Section['type']> = Extract<Section, { type: T }>;

/** A page of its own, at /<slug>. The first section gives it its main heading. */
export interface StorePage {
  slug: string;
  title: string;
  /** For search engines and shared links. */
  description: string;
  sections: Section[];
}

/** What a business says in its own words. Later this comes from its settings in Blendy. */
export interface Content {
  name: string;
  description: string;
  menu: { label: string; path: string }[];
  social: { label: string; url: string }[];
  collections: Collection[];
  home: Section[];
  pages: StorePage[];
}

export const CONTENT = new InjectionToken<Content>('the words and pictures of the store');
