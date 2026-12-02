import { Fragment } from "react";
import {
  IconHelp,
  IconMail,
  IconPencil,
  IconSearch,
  IconSettings,
  IconSpeakerphone,
  IconSparkles,
  IconBookmark,
} from "@tabler/icons-react";
import { AmazonLogo } from "./Logo";

const NAV_LINKS = [
  "Manage products",
  "Manage orders",
  "Manage transactions",
  "Manage account health",
  "Feedback manager",
  "Manage A-Z claims",
  "Manage claims",
  "Performance notifications",
  "Seller university",
  "Add products",
  "Manage Safe-T claims",
];

/* Amazon's own 16px header icons (ngstrim-icon), copied from the captured page. */
const ICONS = {
  menu: (
    <path d="M15 3H1M15 8H1M15 13H1" strokeWidth="2" strokeLinecap="square" />
  ),
  caret: (
    <path
      d="M8 11L12 5H4L8 11Z"
      fill="currentColor"
      stroke="currentColor"
      strokeLinejoin="round"
    />
  ),
  /* Filled storefront, matching the captured account header. */
  store: (
    <path
      fillRule="evenodd"
      d="M0 1H16V5H0V1ZM2 6H14V15H2V6ZM4 8V11H7V8H4ZM9 8V15H12V8H9Z"
      stroke="none"
    />
  ),
};

function Icon({ name, title, className = "sc-icon sc-icon--stroke" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      role={title ? "img" : undefined}
    >
      {ICONS[name]}
    </svg>
  );
}

export function Header({ senderName }) {
  const toolbarItems = [
    { ToolIcon: IconSearch, label: "Search" },
    { ToolIcon: IconSparkles, label: "AI tools" },
    { ToolIcon: IconSpeakerphone, label: "Announcements" },
    { ToolIcon: IconMail, label: "Messages" },
    { ToolIcon: IconHelp, label: "Help" },
    { ToolIcon: IconSettings, label: "Settings" },
  ];

  return (
    <header className="sc-header">
      {/* Global header */}
      <div className="sc-header-row">
        <div className="sc-header-item">
          <span className="sc-header-menu">
            <Icon name="menu" />
          </span>
          <span className="sc-header-logo">
            <AmazonLogo />
          </span>
        </div>

        <span className="sc-header-seller">
          <Icon name="store" className="sc-icon sc-icon--fill" />
          {senderName}
        </span>

        <span className="sc-header-separator" />

        <span className="sc-header-marketplace">
          United States
          <Icon name="caret" className="sc-icon sc-icon--fill" />
        </span>

        <span className="sc-header-separator" />

        <span className="sc-health-badge">Healthy</span>
      </div>

      {/* Icon toolbar */}
      <div className="sc-icon-toolbar">
        {toolbarItems.map(({ ToolIcon, label }, index) => (
          <Fragment key={label}>
            <div className="sc-icon-cell" title={label}>
              <ToolIcon size={20} stroke={2.4} />
            </div>
            {index < toolbarItems.length - 1 && (
              <span className="sc-header-separator" />
            )}
          </Fragment>
        ))}
      </div>

      {/* Secondary navigation */}
      <nav className="sc-nav">
        <IconBookmark size={16} className="sc-icon" />

        {NAV_LINKS.map((label) => (
          <a className="sc-nav-link" href="#order-preview" key={label}>
            {label}
          </a>
        ))}

        <IconPencil size={16} className="sc-icon" />
        {/* <span className="sc-nav-edit">
        </span> */}
      </nav>
    </header>
  );
}
