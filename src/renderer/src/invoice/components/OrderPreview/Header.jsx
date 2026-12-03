import React from "react";
import "./Header.css";
import { AmazonLogo } from "./Logo";
import { IconBuildingStore, IconCaretDown, IconCaretDownFilled, IconChevronDown } from "@tabler/icons-react";

const secondaryLinks = [
  { label: "Manage products", href: "/amazonsell/manage-products" },
  { label: "Manage orders", href: "/amazonsell/orders/all" },
  { label: "Manage transactions", href: "/manage/finance/transactions" },
  { label: "Manage account health", href: "/performance/dashboard" },
  { label: "Feedback manager", href: "/feedback-manager/index.html" },
  { label: "Manage A-Z claims", href: "/gp/guarantee-claims/home.html" },
  { label: "Manage claims", href: "/gp/chargebacks/home.html" },
  { label: "Performance notifications", href: "/performance/notifications" },
  { label: "Seller university", href: "/su/learn" },
  { label: "Add products", href: "/product-search" },
  { label: "Manage Safe-T claims", href: "/safet-claims" },
];

function MenuIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M15 3H1M15 8H1M15 13H1" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="m11 11 4 4M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10Z" />
    </svg>
  );
}

function BookmarkIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="m6.19 13.275-4.19.7.7-4.19 7.2-7.2c.78-.78 2.05-.78 2.83 0l.66.66c.78.78.78 2.05 0 2.83l-7.2 7.2ZM9 3.995l3 3" />
    </svg>
  );
}

function UtilityIcon({ type }) {
  const paths = {
    action: "M10.5 12.6 14.5 8.9M7.5 12.3l3 2.4",
    announcement: "M2 7h3l7-4v10l-7-4H2zM5 9l1 4",
    mail: "M2 4h12v9H2zM2 5l6 5 6-5",
    help: "M8 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM6.5 6.5a1.6 1.6 0 1 1 2.7 1.1C8.5 8.3 8 8.6 8 9.5M8 11.5v.1",
    settings:
      "M8 2v2M8 12v2M2 8h2M12 8h2M3.8 3.8l1.4 1.4M10.8 10.8l1.4 1.4M12.2 3.8l-1.4 1.4M5.2 10.8l-1.4 1.4M11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  };

  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d={paths[type]} />
    </svg>
  );
}

function MainHeader({
  senderName = "Your Store",
  marketplace = "United States",
  accountHealth = "Healthy",
  onMenuClick,
  onUtilityClick,
}) {
  return (
    <div className="amazon-header__main">
      <div className="amazon-header__identity">
        <button
          className="amazon-header__menu-button"
          aria-label="Open menu"
          onClick={onMenuClick}
          type="button"
        >
          <MenuIcon />
        </button>

        <AmazonLogo />

        <div className="amazon-header__account">
          <div className="amazon-header__store">
            <span className="amazon-header__store-icon">
              <IconBuildingStore size={16} />
            </span>
            <span>{senderName}</span>
          </div>

          <span className="amazon-header__separator" />

          <button className="amazon-header__marketplace" type="button">
            {marketplace}
            <span className="amazon-header__caret"><IconCaretDownFilled size={18} fill="white" /></span>
          </button>

          <span className="amazon-header__separator" />

          <a className="amazon-header__health" href="/performance/dashboard">
            <span>Account Health</span>
            <span className="amazon-header__health-status">
              {accountHealth}
            </span>
          </a>
        </div>
      </div>

      <div className="amazon-header__search">
        <input
          type="search"
          placeholder="Search for anything"
          aria-label="Search for anything"
        />
        <button type="button" aria-label="Search">
          <SearchIcon />
        </button>
      </div>

      <div className="amazon-header__utilities">
        {[
          // ["action", "Action Center"],
          ["announcement", "Announcements"],
          ["mail", "Messages"],
          ["help", "Help"],
          ["settings", "Settings"],
        ].map(([type, label]) => (
          <button
            key={type}
            type="button"
            aria-label={label}
            title={label}
            onClick={() => onUtilityClick?.(type)}
          >
            <UtilityIcon type={type} />
          </button>
        ))}
      </div>
    </div>
  );
}

function SecondaryNavigation({ activeHref, onEditClick }) {
  return (
    <nav className="amazon-header__secondary" aria-label="Seller navigation">
      <span className="amazon-header__bookmark">
        <BookmarkIcon />
      </span>

      <div className="amazon-header__links">
        {secondaryLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className={
              activeHref === link.href
                ? "amazon-header__link is-active"
                : "amazon-header__link"
            }
          >
            {link.label}
          </a>
        ))}
      </div>

      <button
        className="amazon-header__edit"
        type="button"
        aria-label="Edit navigation"
        onClick={onEditClick}
      >
        <EditIcon />
      </button>
    </nav>
  );
}

export default function AmazonHeader({
  senderName = "Your Store",
  marketplace = "United States",
  accountHealth = "Healthy",
  activeHref = "/amazonsell/orders/all",
  onMenuClick,
  onUtilityClick,
  onEditClick,
}) {
  return (
    <header className="amazon-header">
      <MainHeader
        senderName={senderName}
        marketplace={marketplace}
        accountHealth={accountHealth}
        onMenuClick={onMenuClick}
        onUtilityClick={onUtilityClick}
      />

      <SecondaryNavigation activeHref={activeHref} onEditClick={onEditClick} />
    </header>
  );
}
