# Amazon Order Preview

Local-first Windows Electron app that captures order details in a form, stores them in SQLite, and (coming soon) renders an Amazon-style preview downloadable as PNG/JPEG.

Built on the same stack as the Invoice Generator app (Electron + Vite + React 19 + Mantine 9 + SQLite).

## Stack

- Electron 45, Vite 8, React 19, Mantine 9
- `node:sqlite` — orders stored in `%APPDATA%\amazon-order-preview\database\orders.sqlite`
- `electron-builder` — NSIS + portable Windows installer

## Commands

Run from `C:\Users\mprof\OneDrive\Desktop\amz/app`:

```powershell
npm install
npm run dev
npm run build
npm run dist   # NSIS + portable under release/
```

## Current scope (this cycle)

- **Order form** with fields: Order number, Tracking number, Order date, Buyer name, Shipping address, Payment method, Items total, Tax, Grand total
- **Items table**: Product name, Quantity, Price, Product image (file upload with thumbnail preview)
- **Save** — stores the order and its line items (including product image as base64) in SQLite
- **History** — lists saved orders with edit/delete

## Not yet implemented

- Amazon-style preview (JSX component)
- PNG/JPEG image download
- Excel import

The next cycle will add the preview + download while reusing the same form data and SQLite schema.
