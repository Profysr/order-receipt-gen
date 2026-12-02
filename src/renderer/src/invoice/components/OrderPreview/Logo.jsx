import amazonLogo from "../../../assets/asset-preview.png";

export function AmazonLogo() {
  return (
    <a
      href="/amazonsell"
      data-url="/amazonsell"
      className="ngstrim-logo-link"
      aria-label="Amazon"
    >
      <img src={amazonLogo} alt="" />
    </a>
  );
}
