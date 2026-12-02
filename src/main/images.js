// Product images are stored as files in the app's userData folder; the database only keeps the relative path (e.g. "images/<uuid>.jpg").
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, resolve, sep } from "node:path";
import { randomUUID } from "node:crypto";
import { nativeImage } from "electron";
import {
  MAX_IMAGE_BYTES,
  MAX_IMAGE_EDGE,
  imageSizeError,
  sniffImageMime,
} from "../shared/image-rules.js";

const IMAGE_DIR = "images";
const JPEG_QUALITY = 82;

function hasTransparency(image) {
  const bitmap = image.toBitmap();
  for (let index = 3; index < bitmap.length; index += 4) {
    if (bitmap[index] !== 255) return true;
  }
  return false;
}

export function createImageStore(rootDir) {
  const directory = join(rootDir, IMAGE_DIR);
  mkdirSync(directory, { recursive: true });

  // Only files inside the image folder are reachable; the path comes from the database and must never escape it.
  function resolveFile(relativePath) {
    const text = String(relativePath ?? "").replace(/\\/g, "/");
    if (!text.startsWith(`${IMAGE_DIR}/`)) return null;
    const absolute = resolve(rootDir, text);
    if (!absolute.startsWith(resolve(directory) + sep)) return null;
    return absolute;
  }

  function remove(relativePath) {
    const absolute = resolveFile(relativePath);
    if (!absolute || !existsSync(absolute)) return false;
    rmSync(absolute, { force: true });
    return true;
  }

  return {
    /**
     * Validate, resize and store an image. Returns its relative path.
     */
    save(bytes) {
      const buffer = Buffer.from(bytes);
      if (!sniffImageMime(buffer)) {
        throw new Error("Only PNG or JPG images are supported.");
      }
      if (buffer.length > MAX_IMAGE_BYTES) {
        throw new Error(imageSizeError());
      }

      let image;
      try {
        image = nativeImage.createFromBuffer(buffer);
      } catch {
        throw new Error("The image could not be read.");
      }
      if (image.isEmpty()) throw new Error("The image could not be read.");

      const { width, height } = image.getSize();
      const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(width, height));
      const output =
        scale < 1
          ? image.resize({
              width: Math.round(width * scale),
              height: Math.round(height * scale),
              quality: "good",
            })
          : image;

      // JPEG has no alpha channel, so transparent images stay PNG.
      const transparent = hasTransparency(output);
      const data = transparent ? output.toPNG() : output.toJPEG(JPEG_QUALITY);
      const path = `${IMAGE_DIR}/${randomUUID()}.${transparent ? "png" : "jpg"}`;
      writeFileSync(resolve(rootDir, path), data);

      const size = output.getSize();
      return {
        path,
        mime: transparent ? "image/png" : "image/jpeg",
        width: size.width,
        height: size.height,
      };
    },

    read(relativePath) {
      const absolute = resolveFile(relativePath);
      if (!absolute || !existsSync(absolute)) return null;
      return readFileSync(absolute);
    },

    remove,

    removeMany(paths) {
      (paths || []).forEach((path) => remove(path));
    },

    /**
     * Delete files no order refers to any more (failed saves, replaced images).
     */
    sweep(referenced) {
      const keep = new Set(referenced || []);
      readdirSync(directory, { withFileTypes: true }).forEach((entry) => {
        if (!entry.isFile()) return;
        const path = `${IMAGE_DIR}/${entry.name}`;
        if (!keep.has(path))
          rmSync(join(directory, entry.name), { force: true });
      });
    },
  };
}
