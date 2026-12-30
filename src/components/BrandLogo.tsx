interface BrandLogoProps {
  size?: number;
}

export function BrandLogo({ size = 32 }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="9" fill="#0f1f2e" stroke="#2dd4bf" strokeOpacity="0.45" />
      <path d="M18 7L28 12.5V23.5L18 29L8 23.5V12.5L18 7Z" stroke="#2dd4bf" strokeWidth="1.75" />
      <path d="M18 7V18M18 18L28 12.5M18 18L8 12.5" stroke="#5eead4" strokeWidth="1.5" strokeOpacity="0.85" />
      <path d="M18 18V29" stroke="#f59e0b" strokeWidth="1.75" />
      <circle cx="18" cy="18" r="2.2" fill="#f59e0b" />
    </svg>
  );
}
