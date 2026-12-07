// The productImage column holds a file name from the bulk-images folder chosen
// in Settings. The app copies each file into its own image folder, so the
// preview and the exported JPEG show the photo like a manually uploaded one.
import { convertToWebP } from '../../invoice/imageUpload.js'

/**
 * Replace each row's product image file name with an image stored by the app.
 * A file that cannot be read makes its row invalid.
 */
export async function importProductImages(rows, api) {
  for (const row of rows) {
    const item = row.entry?.items?.[0]
    const source = String(item?.productImage ?? '').trim()
    if (!source) continue
    try {
      const bytes = await api.readBulkImage(source)
      const webp = await convertToWebP(new Blob([bytes]))
      const saved = await api.saveImage(webp)
      item.productImage = saved.path
    } catch (error) {
      // The file name stays only in the error message; the row keeps an empty
      // image so it cannot pass validation with a file the app cannot read.
      item.productImage = ''
      row.errors.push(`Product image: ${error instanceof Error ? error.message : String(error)}`)
      row.isValid = false
    }
  }
  return rows
}
