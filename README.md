# Amazon Order Preview

Local-first Windows Electron app that captures order details in a form, stores them in SQLite, and (coming soon) renders an Amazon-style preview downloadable as PNG/JPEG.

Built on the same stack as the Invoice Generator app (Electron + Vite + React 19 + Mantine 9 + SQLite).

## Stack

- Electron 45, Vite 8, React 19, Mantine 9
- `node:sqlite` — orders stored in Electron's userData folder: `%APPDATA%\<app name>\database\orders.sqlite`
  (`arp` in dev, from the `name` field in `package.json`)
- `electron-builder` — NSIS + portable Windows installer

## Commands

Run from `C:\Users\mprof\OneDrive\Desktop\amz/app`:

```powershell
npm install
npm run dev
npm test       # 11 unit tests (database layer + form/DB mapping)
npm run build
npm run dist   # NSIS + portable under release/
```

### End-to-end smoke test

Exercises the real main → preload → renderer → SQLite path (bootstrap, save, list,
count, get, delete) and prints `SMOKE_TEST_OK`:

```powershell
$env:AMZ_APP_SMOKE_TEST='1'; npx electron .
```

## Data model

> **Warning — the data folder name is an accident of `package.json`.**
> `%APPDATA%\<app name>` comes from the `name` field in `package.json` (`arp` in dev). Rename the
> app, or run it under a different name, and it silently starts with an empty database and an empty
> image folder while the old data stays behind. Pin it with
> `app.setPath('userData', join(app.getPath('appData'), 'amazon-order-preview'))` before shipping
> (move the existing folder across first, or the saved orders and images stay behind).

Money is stored as integer **minor units (cents)** so amounts never drift, matching
the Invoice Generator app. `src/shared/order.js` owns the mapping in both directions:

- `draftToPayload(draft, id)` — form values → save payload (dollars → cents)
- `orderToDraft(row)` — SQLite row → editable form values (cents → dollars)

`orders` table: order_number, tracking_number, order_date, buyer_name,
shipping_address, payment_method, items_total, tax, grand_total, timestamps.
`order_items` table: product, quantity, price, product_image (relative path to the image file).

## Product images

Images are **files**, not database blobs:

- The renderer decodes the picked PNG/JPG, resizes it (long edge ≤ 1000 px) and re-encodes it
  as **WebP** with a canvas — one format on disk, no image library in the app.
- The file is written to `<userData>\images\<uuid>.webp` (`%APPDATA%\arp\images\…` in dev); the
  database only keeps the relative path (`images/<uuid>.webp`).
- The main process serves them to the renderer over the `amz-img://` scheme.
- Chromium blocks CORS for custom schemes, so the images load as plain `<img src>` only. The
  PNG/JPEG export reads the bytes over IPC (`image:read`) and swaps them in as a `data:` URI
  before capture — html-to-image's own `fetch()` of an `amz-img://` URL fails, which would
  silently drop the photo from the export.
- Limits: 5 MB input, 2 MB stored, PNG/JPG input only (checked by magic bytes).
- Files are deleted when the order is deleted or the image is replaced or removed; a sweep at
  startup deletes files no order refers to any more.
- Back up the whole userData folder — copying `orders.sqlite` alone loses the images.

## Current scope (this cycle)

- **Order form** with fields: Order number, Tracking number, Order date, Buyer name, Shipping address, Payment method, Items total, Tax, Grand total
- **Items table**: Product name, Quantity, Price, Product image (file upload with thumbnail preview)
- **Save** — stores the order and its line items in SQLite, and the product image as a WebP file
- **History** — lists saved orders with edit/delete

## Not yet implemented

- Amazon-style preview (JSX component)
- PNG/JPEG image download
- Excel import

The next cycle will add the preview + download while reusing the same form data and SQLite schema.
