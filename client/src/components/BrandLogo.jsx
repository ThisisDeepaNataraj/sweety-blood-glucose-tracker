export default function BrandLogo({ size = 36 }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.65rem' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#0d9488" />
        <path
          d="M32 11C32 11 16 27.5 16 39C16 47.8366 23.1634 55 32 55C40.8366 55 48 47.8366 48 39C48 27.5 32 11 32 11Z"
          fill="#ffffff"
        />
        <path
          d="M21.5 39H26.5L29.5 32L34 45L37.5 36.5L39.5 39H43"
          stroke="#0d9488"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="brand-title">
        <span className="brand-name">Sweety</span>
        <span className="brand-subtitle">Blood Glucose Tracker</span>
      </span>
    </span>
  );
}
