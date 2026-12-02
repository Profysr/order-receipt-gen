import { IconPencil } from "@tabler/icons-react";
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
    <path
      d="M15 3H1M15 8H1M15 13H1"
      strokeWidth="2"
      strokeLinecap="square"
    />
  ),
  search: <path d="m11 11 4 4M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10Z" />,
  genAi: (
    <>
      <path
        strokeLinejoin="round"
        strokeWidth="2"
        fill="none"
        d="M6.15 10.3649L8 15.0049L9.86 10.3649L14.5 8.50488L9.86 6.65488L8 2.00488L6.15 6.65488L1.5 8.50488L6.15 10.3649Z"
      />
      <path
        d="M2.38 4.915C2.4 4.965 2.45 4.995 2.5 4.995C2.55 4.995 2.62 4.915 2.62 4.915L3.28 3.275L4.92 2.615C4.97 2.595 5 2.545 5 2.495C5 2.445 4.92 2.375 4.92 2.375L3.28 1.715L2.62 0.075C2.58 -0.025 2.42 -0.025 2.38 0.075L1.72 1.715L0.0799942 2.375C0.0299942 2.395 0 2.445 0 2.495C0 2.545 0.0799942 2.615 0.0799942 2.615L1.72 3.275L2.38 4.915Z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  announcement: (
    <>
      <path d="M7 4L14.3244 1.25334C14.6513 1.13076 15 1.3724 15 1.7215V13.2785C15 13.6276 14.6513 13.8692 14.3244 13.7467L7 11" />
      <path d="M1 6C1 4.89543 1.89543 4 3 4H7V11H3C1.89543 11 1 10.1046 1 9V6Z" />
      <path d="M9.93649 12.1466C9.66614 13.4393 8.51989 14.4102 7.14687 14.4102C5.57286 14.4102 4.29688 13.1342 4.29688 11.5602C4.29688 11.3685 4.31579 11.1813 4.35187 11.0002" />
    </>
  ),
  envelope: (
    <>
      <path d="m1 3 7 6 7-6" />
      <path d="M15 3H1v10h14V3Z" />
    </>
  ),
  help: (
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M8 16C3.58172 16 0 12.4183 0 8C0 3.58172 3.58172 0 8 0C12.4183 0 16 3.58172 16 8C16 12.4183 12.4183 16 8 16ZM8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14ZM8.32 5.804C8.48 5.932 8.56 6.12 8.56 6.368C8.56 6.632 8.48 6.864 8.32 7.064C8.16 7.264 7.896 7.464 7.528 7.664L6.832 8.036L6.964 9.524H8.716V8.804C9.428 8.42 9.94 8.024 10.252 7.616C10.564 7.208 10.72 6.728 10.72 6.176C10.72 5.472 10.488 4.924 10.024 4.532C9.56 4.132 8.916 3.932 8.092 3.932C7.3 3.932 6.54 4.12 5.812 4.496V6.092C6.5 5.772 7.112 5.612 7.648 5.612C7.944 5.612 8.168 5.676 8.32 5.804ZM6.928 12.308C7.168 12.54 7.48 12.656 7.864 12.656C8.248 12.656 8.556 12.54 8.788 12.308C9.028 12.076 9.148 11.772 9.148 11.396C9.148 11.02 9.028 10.716 8.788 10.484C8.556 10.252 8.248 10.136 7.864 10.136C7.48 10.136 7.168 10.252 6.928 10.484C6.696 10.716 6.58 11.02 6.58 11.396C6.58 11.772 6.696 12.076 6.928 12.308Z"
      fill="currentColor"
      stroke="none"
    />
  ),
  gear: (
    <>
      <path
        d="M6.11048 1.72895C6.18048 1.30955 6.55049 1 6.97049 1H8.99048C9.42048 1 9.78047 1.30955 9.85047 1.72895L10.0205 2.72753C10.0705 3.01712 10.2605 3.25677 10.5205 3.40655C10.5805 3.43651 10.6305 3.46647 10.6905 3.50642C10.9405 3.6562 11.2505 3.70614 11.5305 3.60628L12.4805 3.25677C12.8805 3.10699 13.3305 3.25678 13.5505 3.63624L14.5605 5.38374C14.7705 5.75321 14.6905 6.22254 14.3605 6.49216L13.5805 7.13125C13.3505 7.32097 13.2405 7.61055 13.2505 7.90014V8.09986C13.2505 8.38945 13.3605 8.67903 13.5805 8.86875L14.3605 9.50784C14.6905 9.77746 14.7805 10.2468 14.5605 10.6163L13.5505 12.3638C13.3405 12.7332 12.8905 12.893 12.4905 12.7432L11.5405 12.3937C11.2605 12.2939 10.9605 12.3338 10.7005 12.4936C10.6405 12.5235 10.5905 12.5635 10.5305 12.5934C10.2705 12.7332 10.0805 12.9829 10.0305 13.2725L9.86048 14.271C9.79048 14.6904 9.42049 15 9.00049 15H6.98047C6.55047 15 6.19049 14.6904 6.12049 14.271L5.95047 13.2725C5.90047 12.9829 5.71047 12.7432 5.45047 12.5934C5.39047 12.5635 5.34049 12.5335 5.28049 12.4936C5.03049 12.3438 4.72049 12.2939 4.44049 12.3937L3.49048 12.7432C3.09048 12.893 2.64048 12.7432 2.43048 12.3638L1.42047 10.6163C1.21047 10.2468 1.29049 9.77746 1.62049 9.50784L2.40048 8.86875C2.63048 8.67903 2.74047 8.38945 2.73047 8.09986V7.90014C2.73047 7.60056 2.62048 7.32097 2.40048 7.13125L1.62049 6.49216C1.29049 6.22254 1.20047 5.75321 1.42047 5.38374L2.43048 3.63624C2.64048 3.26676 3.09049 3.10699 3.50049 3.25677L4.45047 3.60628C4.73047 3.70614 5.03047 3.66619 5.29047 3.50642C5.35047 3.47646 5.40048 3.43651 5.46048 3.40655C5.72048 3.26675 5.91048 3.0271 5.96048 2.72753L6.11048 1.72895Z"
        strokeWidth="1.5"
      />
      <path
        d="M10 8C10 9.1 9.1 10 8 10C6.9 10 6 9.1 6 8C6 6.9 6.9 6 8 6C9.1 6 10 6.9 10 8Z"
        strokeWidth="1.5"
      />
    </>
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
    { icon: "search", label: "Search" },
    { icon: "genAi", label: "AI tools" },
    { icon: "announcement", label: "Announcements" },
    { icon: "envelope", label: "Messages" },
    { icon: "help", label: "Help" },
    { icon: "gear", label: "Settings" },
  ];

  return (
    <header className="sc-header">
      {/* Global header */}
      <div className="sc-header-row">
        <span className="sc-header-menu">
          <Icon name="menu" />
        </span>

        <span className="sc-header-logo">
          <AmazonLogo />
        </span>

        <span className="sc-header-store">
          <Icon name="store" className="sc-icon sc-icon--fill" />
        </span>

        <span className="sc-header-seller">{senderName}</span>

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
        {toolbarItems.map(({ icon, label }) => (
          <div className="sc-icon-cell" key={label} title={label}>
            <Icon name={icon} />
          </div>
        ))}
      </div>

      {/* Secondary navigation */}
      <nav className="sc-nav">
        <svg
          className="sc-nav-bookmark"
          viewBox="0 0 512 512"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M149 64h214q17 0 30 13t13 30v331l-135-90-135 90V107q0-17 13-30t30-13z" />
        </svg>

        {NAV_LINKS.map((label) => (
          <a className="sc-nav-link" href="#order-preview" key={label}>
            {label}
          </a>
        ))}

        <span className="sc-nav-edit">
          <IconPencil size={15} />
        </span>
      </nav>
    </header>
  );
}
