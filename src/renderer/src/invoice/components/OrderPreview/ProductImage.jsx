export default function ProductImage({ item }) {
  if (!item?.productImage)
    return <div className="preview-image preview-image--empty" />;
  return (
    <img
      className="preview-image"
      src={item.productImage}
      alt={item.productName || "Product"}
    />
  );
}
