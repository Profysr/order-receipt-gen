import { imageUrl } from "../../imageUrl.js";

export default function ProductImage({ item }) {
  const src = imageUrl(item?.productImage);
  if (!src) return <div className="preview-image preview-image--empty" />;
  return (
    <img
      className="preview-image"
      src={src}
      alt={item.productName || "Product"}
      crossOrigin="anonymous"
    />
  );
}
