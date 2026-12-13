function CalibrMark({ size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="brand-logo-svg"
    >
      <path
        d="M38.2 15.2A17 17 0 1 0 38.2 32.8"
        stroke="#38523e"
        strokeWidth="5.4"
        strokeLinecap="butt"
      />
      <path
        d="M39.5 16.5H29.5M39.5 31.5H29.5"
        stroke="#38523e"
        strokeWidth="4.4"
        strokeLinecap="square"
      />
      <path
        d="M29.62 21.53A6.6 6.6 0 1 1 27.00 18.40L24.8 22.7Z"
        fill="#c46a3b"
      />
    </svg>
  );
}

export default function BrandLogo({ subtitle = '', size = 'md' }) {
  const iconSize = size === 'lg' ? 38 : size === 'sm' ? 28 : 32;
  return (
    <span className={`brand-logo brand-logo-${size}`}>
      <CalibrMark size={iconSize} />
      <span className="brand-logo-text">
        <strong className="brand-logo-name">Calibr</strong>
        {subtitle && <small className="brand-logo-sub">{subtitle}</small>}
      </span>
    </span>
  );
}
