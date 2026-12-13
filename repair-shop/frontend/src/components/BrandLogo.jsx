export default function BrandLogo({ subtitle = '', size = 'md' }) {
  const iconSize = size === 'lg' ? 40 : size === 'sm' ? 30 : 36;
  return (
    <span className={`brand-logo brand-logo-${size}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="brand-logo-svg"
      >
        <rect width="48" height="48" rx="12" fill="#10b981" fillOpacity="0.14" />
        <rect x="1.5" y="1.5" width="45" height="45" rx="10.5" stroke="#10b981" strokeWidth="2.2" />
        <rect x="14.5" y="9.5" width="19" height="29" rx="3.8" stroke="#34d399" strokeWidth="2.3" />
        <line x1="21" y1="13" x2="27" y2="13" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
        <circle cx="24" cy="34" r="1.5" fill="#34d399" />
        <path
          d="M19.5 23L22.6 26.2L29.2 19.2"
          stroke="#10b981"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="brand-logo-text">
        <strong className="brand-logo-name">
          Repair<span>Flow</span>
        </strong>
        {subtitle && <small className="brand-logo-sub">{subtitle}</small>}
      </span>
    </span>
  );
}
