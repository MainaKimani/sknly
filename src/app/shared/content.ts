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
  /** A word or two, for the bar under the slides. */
  name: string;
  brow?: string;
  /** In headings, *stars* around words put them in italics. */
  heading: string;
  text: string;
  button: Link;
  more?: Link;
  /** The SKU whose photo it shows, or the path of a picture of its own, as "/campaign/eid.jpg". */
  photo: string;
  /** What to keep in sight when the photo is cropped, as "70% 20%". */
  focus?: string;
  /** Light words, on a dark photo. */
  dark?: boolean;
}

/** What tops a listing, beside its name. */
export interface Banner {
  brow?: string;
  text: string;
  photo?: string;
  focus?: string;
}

/** One matter in a text, under its own heading. */
export interface WordsPart {
  heading: string;
  text: string[];
  list?: string[];
  /** Whether to list where it delivers and for how much, from Blendy. */
  areas?: boolean;
  /** What the business still has to settle. Said on the page, which search engines then skip. */
  undecided?: string;
  link?: Link;
}

/** The home page is a list of these. Most fill themselves from Blendy. */
export type Section =
  | { type: 'hero'; label: string; slides: Slide[] }
  | { type: 'facts'; facts: string[] }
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
    }
  /** The message is for WhatsApp, after "Hello SKNLY, ". */
  | {
      type: 'booking';
      brow?: string;
      heading: string;
      text: string;
      category: string;
      message: string;
      more?: Link;
    }
  /** A note is small print under the steps. */
  | {
      type: 'steps';
      brow?: string;
      heading: string;
      steps: { heading: string; text: string }[];
      note?: string;
    }
  /** Pictures are SKUs, by the category's name, in the order to show them. */
  | { type: 'categories'; brow?: string; heading: string; pictures: Record<string, string> }
  | { type: 'products'; brow?: string; heading: string; collection: string; tinted?: boolean }
  | { type: 'collections'; heading: string; text: string; collections: string[] }
  /** Questions about the skin. Each answer is the slug of a collection. */
  | {
      type: 'guide';
      heading: string;
      questions: {
        question: string;
        answers: { label: string; note: string; collection: string }[];
      }[];
      note: string;
      result: string;
      link: Link;
    }
  /** With a photo it takes the whole width: the photo on one side, the words on the other. */
  | {
      type: 'feature';
      id: string;
      brow?: string;
      heading: string;
      text: string;
      points?: string[];
      button: Link;
      more?: Link;
      photo?: string;
      focus?: string;
      dark?: boolean;
    }
  /** Two or three parts of the business side by side. */
  | {
      type: 'spread';
      label: string;
      items: {
        photo: string;
        focus?: string;
        brow?: string;
        heading: string;
        text: string;
        link: Link;
      }[];
    }
  | { type: 'visit'; heading: string; text: string }
  /** To read, as a policy. Folded, each heading is a question that opens its answer. */
  | { type: 'words'; heading: string; text?: string; folded?: boolean; parts: WordsPart[] }
  | { type: 'contact'; heading: string; text: string; undecided?: string };

export type SectionOf<T extends Section['type']> = Extract<Section, { type: T }>;

/** A page of its own, at /<slug>. The first section gives it its main heading. */
export interface StorePage {
  slug: string;
  title: string;
  /** For search engines and shared links. */
  description: string;
  sections: Section[];
}

/** Whether the business still has to settle something that the page says. */
export const isDraft = ({ sections }: StorePage) =>
  sections.some(
    (each) =>
      (each.type === 'contact' && !!each.undecided) ||
      (each.type === 'words' && each.parts.some(({ undecided }) => !!undecided)),
  );

/** What a business says in its own words. Later this comes from its settings in Blendy. */
export interface Content {
  name: string;
  description: string;
  menu: { label: string; path: string }[];
  /** Said on top of every page, after the cost of delivery. */
  strip?: string;
  /** Links to pages that are not in the menu, and what is said over the button to WhatsApp. */
  footer: { links: { label: string; path: string }[]; help: string };
  social: { label: string; url: string }[];
  collections: Collection[];
  /** By the path of the listing. */
  banners?: Record<string, Banner>;
  home: Section[];
  pages: StorePage[];
}

export const CONTENT = new InjectionToken<Content>('the words and pictures of the store');
