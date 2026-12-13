export function Icon({ name, size = 18, className = '' }) {
  const icons = {
    home: (
      <>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        <path d="M9.5 21v-6h5v6" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3 19.5c.6-3.2 2.7-4.8 6-4.8s5.4 1.6 6 4.8" />
        <circle cx="17" cy="9" r="2.4" />
        <path d="M17.5 14.5c1.8.4 3 1.7 3.5 4.2" />
      </>
    ),
    wrench: (
      <path d="M14.7 6.3a4.5 4.5 0 0 0-5.9 5.9L4 17a2.1 2.1 0 1 0 3 3l4.8-4.8a4.5 4.5 0 0 0 5.9-5.9l-2.6 2.6-2.8-2.8 2.4-2.8Z" />
    ),
    inbox: (
      <>
        <path d="M4 13V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7" />
        <path d="M4 13h4.5l1.5 2.5h4l1.5-2.5H20v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-5Z" />
      </>
    ),
    money: (
      <>
        <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
        <circle cx="12" cy="12" r="2.6" />
        <path d="M6.5 10h.01M17.5 14h.01" />
      </>
    ),
    box: (
      <>
        <path d="M12 2.8 20.5 7.5v9L12 21.2 3.5 16.5v-9L12 2.8Z" />
        <path d="M3.5 7.5 12 12.2l8.5-4.7" />
        <path d="M12 12.2v9" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    phone: (
      <>
        <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
        <path d="M10.5 5.5h3" />
        <circle cx="12" cy="18" r="1" />
      </>
    ),
    history: (
      <>
        <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
        <path d="M3.5 4.5v4h4" />
        <path d="M12 7.5V12l3 2" />
      </>
    ),
    chart: (
      <>
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="m7.5 14.5 3.2-4 3 2.5 4.3-6" />
      </>
    ),
    building: (
      <>
        <rect x="4" y="3.5" width="16" height="17" rx="2" />
        <path d="M9 20.5v-4h6v4" />
        <path d="M8 8h2M14 8h2M8 12h2M14 12h2" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="3.4" />
        <path d="M5 19.5c.8-3.3 3.1-5 7-5s6.2 1.7 7 5" />
      </>
    ),
    userCheck: (
      <>
        <circle cx="9.5" cy="8" r="3.2" />
        <path d="M3.5 19.5c.6-3.2 2.7-4.8 6-4.8s5.4 1.6 6 4.8" />
        <path d="m16.5 11.5 1.8 1.8 3.2-3.3" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="10" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    eye: (
      <>
        <path d="M2.5 12s3.2-5 9.5-5 9.5 5 9.5 5-3.2 5-9.5 5-9.5-5-9.5-5Z" />
        <circle cx="12" cy="12" r="2.2" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m20 20-4.2-4.2" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
      </>
    ),
    logout: (
      <>
        <path d="M9 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5" />
        <path d="M21 12H9" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </>
    ),
    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8.5 12.2 2.3 2.3 4.8-5" />
      </>
    ),
    printer: (
      <>
        <path d="M7 9V4h10v5" />
        <rect x="4" y="9" width="16" height="8" rx="2" />
        <path d="M7 14h10v6H7v-6Z" />
      </>
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </>
    ),
    clipboard: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V2.5h6V4" />
        <path d="M9 10h6M9 14h6" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`rf-icon ${className}`.trim()}
      aria-hidden="true"
    >
      {icons[name] || icons.check}
    </svg>
  );
}
