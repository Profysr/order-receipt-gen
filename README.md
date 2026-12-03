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

## Workflows

### 1. New order → save → download preview

**`src/renderer/src/pages/NewOrderPage.jsx`** + **`src/renderer/src/invoice/OrderEditor.jsx`**

1. On mount, `NewOrderPage` calls `window.orderApi.getBootstrap()` → IPC `order:bootstrap` → `database.nextOrderNumber()` (`src/main/database.js`) returns `ORD-####`.
2. The user fills `OrderForm`. On image pick, `OrderForm.handleImageChange` validates (`checkImageFile`, 5 MB, PNG/JPG), converts to WebP via `convertToWebP` (canvas resize, long edge ≤ 1000 px), then calls `window.orderApi.saveImage(bytes)` → IPC `image:save` → `images.save` (validates WebP magic bytes, 2 MB cap, path-sandboxed to `<userData>\images\`). The relative path (`images/<uuid>.webp`) is stored in `items.0.productImage`; previews load over the `amz-img://` scheme (`src/main/index.js` protocol handler).
3. **Download** runs form validation, then `draftToPayload(values, orderId)` (`src/shared/order.js`) converts form dollars → integer cents for storage. IPC `order:save` → `database.saveOrder` upserts the order (generates `ORD-####` when no `orderId`, replaces all line items, preserves `created_at` on update) and deletes image paths the order no longer references.
4. The same action then calls `exportOrderImage(values)` (`src/renderer/src/invoice/exportImage.jsx`): renders `OrderPreview` off-screen at 1200 px × 2×, inlines product images by reading bytes over IPC (`image:read`) and swapping `amz-img://` srcs for `data:` URIs (Chromium blocks CORS on custom schemes), captures via `html-to-image` to a JPEG blob, then `window.orderApi.exportImage({bytes, name})` → IPC `image:export` → picks a folder (once per batch) and writes via `writeExportedImage` (Windows-safe name, never-overwrite `(n)` suffix).
5. File name defaults to `<trackingId>.jpg`.

### 2. History → view / edit / download

**`src/renderer/src/pages/components/SavedOrdersPage.jsx`**

- Lists saved orders via `window.orderApi.listOrders({page, pageSize, search})` → IPC `order:list` → `database.listOrders` (LIKE search over order ID / tracking ID / customer name, paginated, ordered by `created_at DESC`).
- **View**: opens `OrderPreview(orderToDraft(row))` in a modal.
- **Edit**: navigates to `NewOrderPage` with `editOrder`; the form is prefilled via `orderToDraft` + `createEmptyDraft`; saving upserts the same `id`.
- **Download**: same export path as workflow 1 (`exportOrderImage` + `exportImage`), file name `<trackingId>.jpg`.
- **Delete**: the IPC handler `order:delete` exists (`src/main/index.js`) and removes the order plus its item images, but the UI button is commented out (`SavedOrdersPage.jsx`) — not exposed to users.

### 3. Bulk import → validate → edit → export previews

**`src/renderer/src/pages/BulkOrdersPage.jsx`** + **`src/renderer/src/pages/bulk/`**

1. **Template**: `Download Template` → `getSpreadsheetTemplate` → IPC `spreadsheet:template` → `buildTemplateBuffer` (ExcelJS). Columns come from `BULK_TEMPLATE_COLUMNS` (`src/shared/bulk-template.js`), the single source of truth shared by the template, the importer, and the preview table.
2. **Upload**: `.xlsx` / `.xlsm` only → `parseSpreadsheet(buffer)` → IPC `spreadsheet:parse` → ExcelJS loads the first sheet; date cells become `yyyy-mm-dd` strings.
3. **Validate**: `validateOrderImport` (`src/renderer/src/pages/bulk/validation.js`) checks required columns, caps batches at `MAX_ROWS_PER_BATCH` (100 rows), normalizes each row (`normalizeEntry` folds the item columns into `items[0]`), and validates required fields, amount (2 decimals), quantity (≥1 whole), tracking ID (alphanumeric, ≤32 chars), dates (`yyyy-mm-dd`), and destination state (US state code).
4. **Import images**: `importProductImages` (`productImages.js`) reads each row's `productImage` disk path over IPC (`image:read-local` → main `readLocalImage`, ext/size/magic-byte checked), converts via `convertToWebP`, stores via `saveImage`, and replaces the path with the app's stored path. Unreadable images invalidate the row with an error.
5. **Preview**: `PreviewTable` lists rows; only valid rows are selectable; invalid rows show an error-detail modal.
6. **Edit row**: opens `OrderEditor` (`action="save"`) in a modal; `handleEditSave` re-validates through `validateOrderImport` and updates local state only — **the edited row is not written to the database** (known gap; see below).
7. **Export selected**: `useExport` picks the folder once (`image:pick-folder`), then `exportRunner.exportRows` runs sequentially — per job `exportOrderImage` + `image:export` — with per-job success/failure isolation, progress UI, and a "Retry failed" button that re-runs failed jobs into the same folder.

## What exists now (scope)

- Order form: sender, order dates, customer destination, shipping service/tracking, single item with product image upload; amounts stored as integer cents.
- Save to SQLite (`orders` + `order_items`), image stored as WebP file under `<userData>\images\`, database keeps relative path.
- History list with search, pagination, view/edit/download per order.
- Order preview render (`OrderPreview` + subcomponents) shared by the form preview tab, history view, and exports.
- PNG/JPEG preview download (2× capture, JPEG quality 0.92).
- Bulk Excel import with validation, image import, per-row editing, and batched preview export.

## Known gaps (not bugs, just missing)

- Bulk edits and imported orders are **not persisted** to the database; they exist only for the current export session.
- Order **delete** has an IPC handler but no UI button (commented out in `SavedOrdersPage.jsx`).
- Image paths are **not reference-counted**: deleting one order can remove an image another order still displays.
- Renderer caps uploads at 5 MB but the main process caps stored WebP at 2 MB — an in-between file passes the renderer then fails at save.
- Tests cover units (DB, images, export, spreadsheet, validation, form mapping) but **no IPC, preload, renderer-component, or full-workflow tests** exist.

## Data model

Money is stored as integer **minor units (cents)** so amounts never drift, matching
the Invoice Generator app. `src/shared/order.js` owns the mapping in both directions:

- `draftToPayload(draft, id)` — form values → save payload (dollars → cents)
- `orderToDraft(row)` — SQLite row → editable form values (cents → dollars)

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
