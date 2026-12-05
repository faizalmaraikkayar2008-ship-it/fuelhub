import React from 'react';

interface FuelHubLogoProps {
  size?: number;
  className?: string;
}

export const FuelHubLogo: React.FC<FuelHubLogoProps> = ({ size = 36, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="16" fill="#0F5132" />
    <path
      d="M19 16C19 13.7909 20.7909 12 23 12H37C39.2091 12 41 13.7909 41 16V49H19V16Z"
      fill="#FFFFFF"
    />
    <rect x="23" y="16.5" width="14" height="10.5" rx="2.5" fill="#0F5132" />
    <path
      d="M30 18.8C30 18.8 27.3 21.9 27.3 23.6C27.3 25.1 28.5 26.3 30 26.3C31.5 26.3 32.7 25.1 32.7 23.6C32.7 21.9 30 18.8 30 18.8Z"
      fill="#F59E0B"
    />
    <rect x="16.5" y="47.5" width="27" height="4.5" rx="2" fill="#F59E0B" />
    <path
      d="M41 21H44C46.2091 21 48 22.7909 48 25V40C48 41.6569 46.6569 43 45 43C43.3431 43 42 41.6569 42 40V32"
      stroke="#F59E0B"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path d="M46 16.5L50 20.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);
