# Amazon Order Preview — Research & Build Reference

Source of truth for building the Amazon-style order preview in `src/renderer/src/invoice/OrderPreview.jsx`.

## Source assets (outside the repo, `C:\Users\mprof\OneDrive\Desktop\amz\`)

| File | What it is |
|---|---|
| `scr.pdf` | 1-page letter "Print to PDF" of the live Amazon order-details page. **The visual target.** Rendered with `pdftoppm` for inspection. |
| `Screenshot_2-12-2026_10926_.jpeg` | Browser screenshot, scrolled to the content area. |
| `txt.html` | Saved HTML of the page (Seller Central order details). |
| `*.css` (6 files) | AUI + Seller Central stylesheets. The header CSS itself (`header.f24431888598c69aeabd.css`) was **not** captured — header colours were sampled from the PDF instead. |

### Colour-sampling method (verified)
Rendered `scr.pdf` with `pdftoppm` to raw PPM and read pixels directly. **Verified colour-faithful**: body text sampled `#0f1111` and page background `#ffffff`, both of which match the AUI CSS tokens exactly — so no print colour-shift is applied and PDF colours can be trusted.

---

## Page structure (top → bottom)

### 1. Amazon Seller Central header — 3 rows, dark `#161d26`
Row heights: row 1 ≈ 48px, row 2 ≈ 48px, row 3 (nav) ≈ 44px. Separators are 1px `#414d5c`.

**Row 1** — hamburger │ amazon logo │ storefront icon + store name │ divider │ marketplace + caret │ divider │ account-health badge
**Row 2** — icon bar, each icon in a 48px cell separated by a 1px rule: search │ sparkles │ speakerphone │ mail │ help-circle │ settings
**Row 3** — bookmark icon + nav links: Manage products · Manage orders · Manage transactions · Manage account health · Feedback manager · Manage A-Z claims · Manage claims · Performance notifications

### 2. Toolbar (white)
- Title row: **Order details** (28px, weight 400) · `Order ID: #<bold id>` · `|` · `Your Seller Order ID: # Edit` (Edit is a `#2162a1` link)
- Action row: left = **Go back to order list** (dark pill `#303333`); right = **Print packing slip** · **Refund Order** · **Request a review** (white pills, `#888c8c` border, fully rounded)

### 3. Sidebar table — two boxes side by side
- **Order summary** (left) — 2-column key/value grid:
  `Ship by` | `Shipping service` / `Deliver by` | `Fulfillment` / `Purchase date` | `Sales channel`
- **Ship to** (right) — buyer name, address, `Contact Buyer:` link, `Address Type: Residential`

### 4. More details
`Tax Collection Model: MarketplaceFacilitator` · `Tax Collection Responsible Party: Amazon Services LLC`

### 5. Order contents — table
Columns: `Status` │ `Image` │ `Product name` │ `More information` │ `Quantity` │ `Unit price` │ `Proceeds`
- Status = green "Shipped" badge
- More information = Condition / Order Item ID / ASIN / SKU + blue "transparency" tag
- Proceeds = `Item subtotal:` · `Tax:` · `Refund:` (refund shown in `#c45500`)

### 6. Package 1
- Heading `Package 1`, then a row: `Action on package 1` + **Edit shipment** · **Print packing slip** pills
- Grey info panel `#f4f5f6` (border `#e6ebf0`): `Ship date` · `Carrier` · `Shipping service` │ `Tracking ID` · `Ship from`
- Then a second table (`Image` │ `Product name` │ `More information` │ `Quantity` │ `Proceeds` — no Unit price column)

### 7. Footer
`© 1999-2026, Amazon.com, Inc. or its affiliates`

---

## Exact colour palette

| Token | Hex | Source |
|---|---|---|
| Header background | `#161d26` | PDF sample |
| Header row separator | `#414d5c` | PDF sample |
| Healthy badge | `#00802f` | PDF sample |
| Status "Shipped" badge | `#4caf50` | PDF sample |
| Back-to-list pill | `#303333` | PDF sample |
| Body text | `#0f1111` | AUI `--__dChNmAmGoMXsw4B` |
| Secondary text | `#565959` | AUI `--__dChNmAwPaMXsw4B` |
| Link blue | `#2162a1` | AUI `--__dChsbGMXsw4B` |
| Warning orange (Refund) | `#c45500` | AUI `--aok-sfs-color-link-hover-fg` |
| Transparency tag blue | `#0099d9` | PDF sample |
| Box / table border | `#d5d9d9` | AUI `--__dChNmAmGoMXsTxp` |
| Button border | `#888c8c` | AUI `--__dChw-LwPaMXsTxp` |
| Button hover bg | `#f7fafa` | AUI `--__dChw-LwPafIsPxT` |
| Table header row bg | `#f8f8f8` | PDF sample |
| Package info panel bg | `#f4f5f6` | PDF sample |
| Package info border | `#e6ebf0` | PDF sample |
| Footer text | `#5f6b7a` | `.ngs-footer-copyright` |
| Footer border | `#e7e7e7` | `.ngs-footer` |

Typography: `"Amazon Ember", Arial, sans-serif`. Sizes: `.a-size-extra-large` 28/36 · `.a-size-medium` 18/24 · `.a-size-base` 14/20 · `.a-size-small` 12/16 · `.a-size-micro` 10/16.
Button radius: `6.25rem` (pill) per `--__TxpmBloYu`.

---

## Our form field → Amazon field mapping

| Form field (draft) | Amazon position |
|---|---|
| `orderNumber` | Order ID (header) |
| `trackingNumber` | Tracking ID (package panel) |
| `orderDate` | Ship by / Deliver by / Purchase date / Ship date |
| `buyerName` | Ship to name + Contact Buyer |
| `shippingAddress` | Ship to address |
| `paymentMethod` | (not present on the Amazon page — see Open Questions) |
| `itemsTotal` | Order summary totals + Proceeds |
| `tax` | Order summary totals + Proceeds |
| `grandTotal` | Order summary totals |
| `items[].product` | Product name |
| `items[].quantity` | Quantity |
| `items[].price` | Unit price → Item subtotal |
| `items[].productImage` | Image thumbnail (base64 data URL) |

Static Amazon chrome (no form field): store name, marketplace, account-health badge, nav links, "Your Seller Order ID", Tax Collection Model/Party, Condition, Order Item ID, ASIN, SKU, transparency tag, Carrier, Shipping service, Fulfillment, Sales channel, Address Type, Ship from, footer copyright.

---

## Build chunks

- [x] **0. Research** — this file
- [ ] **1. Amazon header + toolbar** — 3-row dark header + white toolbar; preview canvas sized ≥ 1080×768
- [ ] **2. Sidebar table** — Order summary + Ship to boxes
- [ ] **3. Main content** — More details, Order contents table, Package 1 section, footer
- [ ] **4. Wiring + verification** — modal sizing/padding, `npm run build`, `npm test`

## Open questions (for the user)

1. **Payment method** — our form has it, the Amazon page has no matching slot. Where should it go?
2. **Refund row** — no refunds field. Currently omitted; show `Refund: $0.00` instead?
3. **Status badge** — no status field. Hardcode "Shipped"?
4. **Store identity** — "EPIC TRADINGS LLC" hardcoded, or configurable?
5. **Deliver by date** — we only have `orderDate`; Ship by / Deliver by / Purchase date all show the same date today.
