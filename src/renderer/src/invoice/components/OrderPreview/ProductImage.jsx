import { imageUrl } from "../../imageUrl.js";

export default function ProductImage({ item }) {
  const src = imageUrl(item?.productImage);
  if (!src) return <div className="preview-image preview-image--empty" />;
  return (
    // No crossOrigin here: Chromium refuses CORS for custom schemes, so a
    // CORS-mode request to amz-img:// fails and the image never loads. The
    // export must read the bytes over IPC and draw them from a blob: URL.
    <img className="preview-image" src={src} alt={item.productName || "Product"} />
  );
}
