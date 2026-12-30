# Online store

The website where shoppers browse, for one business on Blendy. Today that is SKNLY.
Angular 22, rendered on the server. Products, prices, stock, contacts and delivery fees all
come from `blendy-backend`.

Built so far: home, listings, search, product pages, the bag, checkout with M-Pesa or pay on
delivery, a page to follow an order, booking for the salon and skin sessions, accounts, and pages for
contact, questions, delivery and returns, privacy and terms.

The contact page fills itself from Blendy: the business's details, its branches, and their opening
hours and closed days. Change them in the portal. The words of the other pages are in
`src/store/content.ts`.

In `content.ts`, `undecided` marks what the business still has to settle. The page says so and stays
out of search engines until the last one is gone. **Clear them all before going live.**

## Run it

Needs Node 22 and Blendy's backend, from its `feat/branches-for-shoppers` branch or later.

```
cp .env.example .env    # then fill in STORE_ID
npm install
npm start               # http://localhost:4200
npm test -- --watch=false
```

For the real thing: `npm run build`, then `npm run serve:ssr:store`, which listens on `PORT` or
4000. Settings come from the environment or `.env`; `.env.example` explains them.

## Show it without Blendy

With `DEMO=true` the store answers itself, from sample data. Nothing is charged, delivered or
emailed, and every page says so.

```
npm run build
DEMO=true PORT=4000 NG_ALLOWED_HOSTS=localhost npm run serve:ssr:store
```

- **Change what it shows** in `src/store/demo/*.json`, with photos in
  `public/assets/product_images/`. Then build again.
- Every payment succeeds, unless the phone number ends in 000. An order moves one step every 20
  seconds; refresh its page to see it.
- There are no accounts, as they need emails.
- Orders and bookings are forgotten when the server restarts. Names, phones and emails are never
  kept.
- `render.yaml` puts it on Render: New, Blueprint, then this repository.

## How it is arranged

| Folder | What is in it |
|---|---|
| `src/store/` | **The business's own part:** its words and sections (`content.ts`), and its colours and fonts (`theme.css`) |
| `src/app/shared/` | What any template needs: products, the bag, the shop's details |
| `src/app/editorial/` | The template: how pages and sections look |
| `src/server/` | Passes `/api` and `/media` on to Blendy, or stands in for it in a demo |

Other businesses will use the same template, so **the business's name, words and colours stay in
`src/store/`.** The home page is the list of sections in `content.ts`. A section with nothing to
show hides itself, such as best sellers before the first sale.

## Good to know

- Browsers never talk to Blendy directly. The server passes their requests on and adds the
  business's id, whatever the browser sent. That adds a proxy, which `NUM_PROXIES` in the backend has
  to count, or all shoppers share one checkout limit.
- Pages are only rendered for the addresses in `NG_ALLOWED_HOSTS`.
- The bag is kept in the shopper's browser. Its prices are for show: they are looked up again when
  it is opened, and Blendy sets them at checkout.
- `/media` is Blendy's photos. The store's own fonts are under `/assets`.
