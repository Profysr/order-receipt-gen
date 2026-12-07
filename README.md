# Amazon Order Preview

Local-first Windows Electron app that captures order details in a form, stores them in SQLite, and renders an Amazon-style preview downloadable as PNG/JPEG.

Built on the same stack as the Invoice Generator app (Electron + Vite + React 19 + Mantine 9 + SQLite).

## Stack

- Electron 45, Vite 8, React 19, Mantine 9
- `node:sqlite` — orders stored in Electron's userData folder: `%APPDATA%\<app name>\database\orders.sqlite` (`arp` in dev, from the `name` field in `package.json`)
- `electron-builder` — NSIS + portable Windows installer

## Commands

Run from `C:\Users\mprof\OneDrive\Desktop\amz/app`:

```powershell
npm install
npm run dev
npm test        # 50 unit tests (database layer + form/DB mapping + export)
npm run build
npm run dist    # NSIS + portable under release/
```

### End-to-end smoke test

Exercises the real main → preload → renderer → SQLite path (bootstrap, save, list, count, get, delete) and prints `SMOKE_TEST_OK`:

```powershell
$env:AMZ_APP_SMOKE_TEST='1'; npx electron .
```

## Releasing

1. **Bump the version** in `package.json` (semver, e.g. `1.0.1`). This is what shows in the app and names the release.
2. **Build:** `npm run build` — compiles the main and renderer processes into `out/`.
3. **Bundle:** `npm run dist` — builds, then runs `electron-builder --win nsis`. Outputs the NSIS installer under `release/` (plus the block map and `latest.yml` used by the auto-updater). The portable target is disabled to keep bundling fast.
4. **Publish to GitHub:** set `GH_TOKEN` (a personal access token with `repo` scope) and run `npm run dist`. The `publish` block in `package.json` (provider `github`, owner `Profysr`, repo `order-receipt-gen`) creates the GitHub release and uploads the artifacts. To publish without rebuilding, run `npx electron-builder publish` directly.
5. **Artifacts:** NSIS installer (+ block map and `latest.yml` for the auto-updater) under `release/`. Attach them to the release manually if you publish outside the automated flow.

Notes: bundling targets Windows only (`nsis` + `portable`). Unsigned installers will trigger Windows SmartScreen warnings — get a code-signing certificate if you want trusted installs for end users.

## Background downloads (queue-based)

Bulk exports and batch re-downloads now run through a single in-memory job queue, so two big runs can't overlap and the user can stop one from the sidebar.

**Files**
- `app/src/renderer/src/pages/bulk/jobRegistry.js` — new. A plain module singleton (no React, no IPC) that owns the one active job. Holds `{ id, label, current, total, succeeded, failed, controller, stop() }`, exposes `subscribe(listener) -> unsubscribe`, `start({ total, label }) -> job` (refuses while a job is active), `report(job, { current, succeeded, failed })`, and `stop(job)` (aborts the controller). One job at a time — this is what stops the double-run concurrency bug where BatchHistoryPage re-enabled its Download buttons while the first loop was still running.
- `app/src/renderer/src/pages/bulk/exportRunner.js` — `exportRows` accepts an optional `signal` and checks `signal.aborted` before each job; when aborted it stops the loop and returns the results so far. A cancelled job is not counted as failed — it's simply not started.
- `app/src/renderer/src/invoice/exportImage.jsx` — `exportOrderImage(order, options = {})` accepts `options.signal`, checked between its awaits (fonts.ready, image inlining, canvas). `Default options = {}` keeps all four existing callers working unchanged.
- `app/src/renderer/src/pages/bulk/useExport.js` — bulk export registers its run with the registry and reports progress; its Download button is disabled while the registry has an active job.
- `app/src/renderer/src/pages/components/BatchHistoryPage.jsx` — batch re-download registers its run, disables its Download button while a job is active, and on Stop records the batch row with existing statuses (partially_failed / failed) via `api.updateBatchProgress`.
- `app/src/renderer/src/layout/ExportStatusControl.jsx` — new. Sidebar indicator rendered in `AppSidebar.jsx` next to `UpdatesControl`. Always mounted; subscribes on mount, unsubscribes on unmount. Hidden entirely when no job is running. Expanded (220px): "Writing previews / 12 of 48 / progress bar / red Stop button." Collapsed (56px): two stacked 44px buttons — a spinner with the count, and a red Stop icon.
- `app/src/renderer/src/layout/AppSidebar.jsx` — renders the control.
- `app/src/renderer/src/styles.css` — small block for the control.

**Unchanged:** `main/index.js`, `preload/index.js`, `main/database.js`, `main/export-image.js`, `useBulkOrders.js`, `ExportProgress.jsx`, `BulkOrdersPage.jsx`. No new IPC, no new DB status, no migration — the `export_batches.status` CHECK constraint stays `('pending', 'completed', 'partially_failed', 'failed')`.

**Tests**
- `app/tests/export-runner.test.js` — a stopped run does not start the next job; finished jobs keep their status.
- `app/tests/job-registry.test.js` (new) — subscribe/notify; `start()` refuses while a job is active; `stop()` aborts.

The existing 4 test files stay green — nothing in them asserts the current unmount behavior.

**Explicitly not doing**
- No skip-if-exists / overwrite change — "never overwrite" `(n)` suffix behavior stays.
- No per-order progress in the database — the sidebar indicator is live in-memory; the DB keeps only the final counts it already stores.
- No page-level Stop button — one Stop button in the sidebar, reachable from any page. `ExportProgress.jsx` stays as-is.
- No cancelling the single-order export that runs after saving an order (`NewOrderPage.jsx:65`) — it's one image, a few seconds, and registering it would add scope for little gain.
- No pixelRatio reduction — dropping `2 → 1.5` in `exportImage.jsx:67` would cut raster+encode time roughly 40%, but it visibly reduces output resolution. It's a one-line change if you ever want it; left at 2 for now.

## Data model

> **Warning — the data folder name is an accident of `package.json`.**
> `%APPDATA%\<app name>` comes from the `name` field in `package.json` (`arp` in dev). Rename the app, or run it under a different name, and it silently starts with an empty database and an empty image folder while the old data stays behind. Pin it with `app.setPath('userData', join(app.getPath('appData'), 'amazon-order-preview'))` before shipping (move the existing folder across first, or the saved orders and images stay behind).

Money is stored as integer **minor units (cents)** so amounts never drift, matching the Invoice Generator app. `src/shared/order.js` owns the mapping in both directions:

- `draftToPayload(draft, id)` — form values → save payload (dollars → cents)
- `orderToDraft(row)` — SQLite row → editable form values (cents → dollars)

`orders` table: order_number, tracking_number, order_date, buyer_name, shipping_address, payment_method, items_total, tax, grand_total, timestamps.
`order_items` table: product, quantity, price, product_image (relative path to the image file).

## Product images

Images are **files**, not database blobs:

- The renderer decodes the picked PNG/JPG, resizes it (long edge ≤ 1000 px) and re-encodes it as **WebP** with a canvas — one format on disk, no image library in the app.
- The file is written to `<userData>\images\<uuid>.webp` (`%APPDATA%\arp\images\…` in dev); the database only keeps the relative path (`images/<uuid>.webp`).
- The main process serves them to the renderer over the `amz-img://` scheme.
- Chromium blocks CORS for custom schemes, so the images load as plain `<img src>` only. The PNG/JPEG export reads the bytes over IPC (`image:read`) and swaps them in as a `data:` URI before capture — html-to-image's own `fetch()` of an `amz-img://` URL fails, which would silently drop the photo from the export.
- Limits: 5 MB input, 2 MB stored, PNG/JPG input only (checked by magic bytes).
- Files are deleted when the order is deleted or the image is replaced or removed; a sweep at startup deletes files no order refers to any more.
- Back up the whole userData folder — copying `orders.sqlite` alone loses the images.

## Data location

Orders, the SQLite database and product images live in the app's data folder. By default that is Electron's `userData` folder (`%APPDATA%\arp` in dev, from the `name` field in `package.json`).

Open **Settings** in the sidebar and choose **Choose another folder…** to store data elsewhere (another drive, a synced folder, …). The choice is remembered across restarts; leave it unset and the app keeps using the default location.

Settings also has a separate **Bulk order images** folder for the PNG/JPG source files referenced by the bulk template. By default, the app creates `bulk-images` inside the current data folder; users can choose another location in Settings. The `productImage` cell contains the exact file name (for example, `xyz.png`); the app looks it up in that folder and flags the row when it cannot be found.

**Switching folders on a running app that holds orders or images shows a warning first:** the app restarts with an empty database and image folder in the new location, and the existing data stays where it is — it is not moved automatically. Back up the folder before switching if you want to keep the old data.

> **Warning — the data folder name is an accident of `package.json`.** The default location is `%APPDATA%\<app name>` from the `name` field (`arp` in dev). Renaming the app makes it start with an empty database while the old data stays behind. Pin it with `app.setPath('userData', join(app.getPath('appData'), 'amazon-order-preview'))` before shipping (move the existing folder across first, or the saved orders and images stay behind).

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

Batch re-downloads live on the History page (`BatchHistoryPage.jsx`) and run through the queue described above.

### 3. Bulk import → validate → edit → export previews

**`src/renderer/src/pages/BulkOrdersPage.jsx`** + **`src/renderer/src/pages/bulk/`**

1. **Template**: `Download Template` → `getSpreadsheetTemplate` → IPC `spreadsheet:template` → `buildTemplateBuffer` (ExcelJS). Columns come from `BULK_TEMPLATE_COLUMNS` (`src/shared/bulk-template.js`), the single source of truth shared by the template, the importer, and the preview table. Each column has a `header` (the label in the sheet, e.g. "Tracking ID") and a `key` (the app's field name, e.g. `trackingId`); `columnKeyFor()` translates one into the other when the sheet is read.
2. **Upload**: `.xlsx` / `.xlsm` only → `parseSpreadsheet(buffer)` → IPC `spreadsheet:parse` → ExcelJS loads the first sheet; date cells become `yyyy-mm-dd` strings and headers are translated to the app's field names.
3. **Validate**: `validateOrderImport` (`src/renderer/src/pages/bulk/validation.js`) checks required columns, caps batches at `MAX_ROWS_PER_BATCH` (500 rows), normalizes each row (`normalizeEntry` folds the item columns into `items[0]`), and validates required fields, amount (2 decimals), quantity (≥1 whole), tracking ID (letters, digits, dashes and spaces; no length cap), dates (`yyyy-mm-dd`), destination state (dropdown of US state codes), and shipping service (dropdown of the configured services). Errors name the columns the way the sheet labels them.
4. **Import images**: `importProductImages` (`productImages.js`) sends each row's `productImage` file name to the main process (`image:read-bulk` → `readBulkImage`). The file is resolved inside the bulk-images folder chosen in Settings; the bytes are converted via `convertToWebP` and stored via `saveImage`. A missing or unreadable image invalidates the row with an error.
5. **Preview**: `PreviewTable` lists rows; only valid rows are selectable; invalid rows show an error-detail modal.
6. **Edit row**: opens `OrderEditor` (`action="save"`) in a modal; `handleEditSave` re-validates through `validateOrderImport` and updates local state only — **the edited row is not written to the database** (known gap; see below).
7. **Export selected**: `useExport` picks the folder once (`image:pick-folder`), then `exportRunner.exportRows` runs sequentially — per job `exportOrderImage` + `image:export` — with per-job success/failure isolation, progress UI, and a "Retry failed" button that re-runs failed jobs into the same folder. The run registers with the job queue so it can't overlap another run and can be stopped from the sidebar.

## What exists now (scope)

- Order form: sender, order dates, customer destination, shipping service/tracking, single item with product image upload; amounts stored as integer cents.
- Save to SQLite (`orders` + `order_items`), image stored as WebP file under `<userData>\images\`, database keeps relative path.
- History list with search, pagination, view/edit/download per order, plus batch re-download through the job queue.
- Order preview render (`OrderPreview` + subcomponents) shared by the form preview tab, history view, and exports.
- PNG/JPEG preview download (2× capture, JPEG quality 0.92).
- Bulk Excel import with validation, image import, per-row editing, and batched preview export.
- Background job queue with a sidebar Stop indicator for bulk exports and batch re-downloads.

## Known gaps (not bugs, just missing)

- Bulk edits and imported orders are **not persisted** to the database; they exist only for the current export session.
- Order **delete** has an IPC handler but no UI button (commented out in `SavedOrdersPage.jsx`).
- Image paths are **not reference-counted**: deleting one order can remove an image another order still displays.
- Renderer caps uploads at 5 MB but the main process caps stored WebP at 2 MB — an in-between file passes the renderer then fails at save.
- Tests cover units (DB, images, export, spreadsheet, validation, form mapping) but **no IPC, preload, renderer-component, or full-workflow tests** exist.
