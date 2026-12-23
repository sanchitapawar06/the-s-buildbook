import React from 'react';

interface SignatureLogoProps {
  className?: string;
  size?: number;
  animate?: boolean;
  showFlourish?: boolean;
}

/**
 * Hand-crafted calligraphic signature "S" rendered in metallic gold.
 * Functions as the standalone icon, favicon motif, and primary brand mark.
 */
export const SignatureLogo: React.FC<SignatureLogoProps> = ({
  className = '',
  size = 44,
  animate = false,
  showFlourish = true,
}) => {
  const gradId = React.useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Signature S logo"
      role="img"
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="8" x2="68" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5E2A0" />
          <stop offset="38%" stopColor="#D4AF37" />
          <stop offset="72%" stopColor="#B89226" />
          <stop offset="100%" stopColor="#F0D98A" />
        </linearGradient>
      </defs>

      {/* Primary fountain-pen handwritten S curve */}
      <path
        d="M58.5 19.5C57.2 12.6 46.8 9.2 37.8 11.4C27.2 14 21.8 22.8 23.6 30.2C25.6 38.4 39.2 40.2 48.2 44.6C56.8 48.8 60.4 56.4 53.6 63.4C46.2 71 27.6 70.6 18.8 62.6C15.8 59.8 14.4 56.2 15.6 52.8"
        stroke={`url(#${gradId})`}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animate ? 'signature-stroke-animate' : undefined}
      />

      {/* Secondary fine calligraphic accent loop on upper entry */}
      <path
        d="M52.8 14.2C56.8 13.6 60.6 15.8 61.2 19.6C61.8 23.4 58.2 26.8 53.6 26.4"
        stroke={`url(#${gradId})`}
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.72"
        className={animate ? 'signature-stroke-animate' : undefined}
      />

      {/* Delicate signature tail / underline flourish */}
      {showFlourish && (
        <path
          d="M12.5 67.2C27.2 61.6 46.8 58.4 66.5 57.6C69.2 57.5 68.4 59.8 64.8 61.2"
          stroke={`url(#${gradId})`}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.88"
          className={animate ? 'signature-stroke-animate' : undefined}
        />
      )}
    </svg>
  );
};
