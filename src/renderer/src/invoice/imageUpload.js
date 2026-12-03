// Every uploaded image is converted to WebP in the renderer: Chromium decodes
// the picked file, draws it on a canvas at the target size and encodes it
// again. One format on disk, no image library in the app.
import { MAX_IMAGE_EDGE, sniffImageMime } from "../../../shared/image-rules.js";

const WEBP_QUALITY = 0.82;

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Decode, resize and re-encode a picked image as WebP.
 * Returns the encoded bytes.
 */
export async function convertToWebP(file) {
  // The browser-reported type is not trustworthy, so check the content.
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!sniffImageMime(header)) {
    throw new Error("Only PNG or JPG images are supported.");
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("The image could not be read.");
  }

  const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await toBlob(canvas, "image/webp", WEBP_QUALITY);
  if (!blob || blob.type !== "image/webp") {
    throw new Error("This image could not be converted to WebP.");
  }

  return new Uint8Array(await blob.arrayBuffer());
}
