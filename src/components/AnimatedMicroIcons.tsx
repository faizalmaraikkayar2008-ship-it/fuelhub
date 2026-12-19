import React from 'react';

export interface AnimatedIconProps {
  className?: string;
  active?: boolean;
  trigger?: number;
}

function getSvgClass(className = 'w-5 h-5', play = false): string {
  return `${className} ${play ? 'fh-anim-play' : ''}`.trim();
}

/** 1. Pump Reading: Fuel pump + tilting nozzle + pulsing fuel droplet */
export const AnimatedPumpIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <rect x="4" y="4" width="10" height="16" rx="2" />
    <rect x="6.5" y="6.5" width="5" height="3.5" rx="0.8" fill="currentColor" fillOpacity="0.2" />
    <line x1="3" y1="20" x2="15" y2="20" />
    <g className="fh-nozzle-arm">
      <path d="M14 9h2.5a1.5 1.5 0 0 1 1.5 1.5v4.5a1.5 1.5 0 0 0 3 0V8.5l-2.2-2.2" />
      <circle cx="19" cy="6.2" r="0.9" fill="currentColor" stroke="currentColor" strokeWidth={1.3} />
    </g>
    <path
      d="M9 13.2c.8 1 1.3 1.7 1.3 2.3a1.3 1.3 0 1 1-2.6 0c0-.6.5-1.3 1.3-2.3Z"
      fill="currentColor"
      fillOpacity="0.35"
      stroke="currentColor"
      strokeWidth={1.4}
      className="fh-nozzle-drop"
    />
  </svg>
);

/** 2. Accounts: Lorry/truck body glides slightly + spinning wheels */
export const AnimatedTruckIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <g className="fh-truck-body">
      <path d="M2 7h11v9H2z" />
      <path d="M13 10h4.5l3 3v3H13V10z" />
      <path d="M15.5 11.8h2.6" stroke="currentColor" strokeWidth={1.5} />
    </g>
    <g className="fh-truck-wheel">
      <circle cx="6.5" cy="17.5" r="2.2" fill="currentColor" fillOpacity="0.2" />
      <line x1="6.5" y1="15.8" x2="6.5" y2="19.2" strokeWidth={1.2} />
    </g>
    <g className="fh-truck-wheel">
      <circle cx="17.5" cy="17.5" r="2.2" fill="currentColor" fillOpacity="0.2" />
      <line x1="17.5" y1="15.8" x2="17.5" y2="19.2" strokeWidth={1.2} />
    </g>
  </svg>
);

/** 3. Oil & Duty Oil: Oil can with glowing golden drop dripping down from spout */
export const AnimatedOilIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <g className="fh-oil-can">
      <path d="M4 13h7l3 3v3H4v-6Z" />
      <path d="M6 10h4" />
      <path d="M14 16l5.5-4.5" />
      <path d="M4 14.5H2.5a1 1 0 0 1 0-2H4" />
    </g>
    <path
      d="M20.2 14.5c.8 1.1 1.3 1.9 1.3 2.6a1.3 1.3 0 1 1-2.6 0c0-.7.5-1.5 1.3-2.6Z"
      fill="currentColor"
      fillOpacity="0.3"
      stroke="currentColor"
      strokeWidth={1.4}
      className="fh-oil-drop"
    />
  </svg>
);

/** 4. Distilled Water: Water bottle/droplet with splash & gentle wave ripple */
export const AnimatedWaterIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <path
      d="M12 3.2c2.8 3.6 4.6 6.2 4.6 8.4a4.6 4.6 0 1 1-9.2 0c0-2.2 1.8-4.8 4.6-8.4Z"
      className="fh-water-drop"
    />
    <path
      d="M6.5 18.8c1.6-1 3.3-1 5.5 0s3.9 1 5.5 0"
      stroke="currentColor"
      strokeWidth={1.8}
      className="fh-water-wave"
    />
    <path d="M4.5 21c2-.8 4.2-.8 7.5 0s5.5.8 7.5 0" strokeOpacity="0.6" strokeWidth={1.5} />
  </svg>
);

/** 5. Duty Payment: Wallet with sliding coin/transfer arrow */
export const AnimatedWalletIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h11a2 2 0 0 1 2 2v2" />
    <rect x="3.5" y="7.5" width="16" height="12" rx="2" />
    <g className="fh-wallet-coin">
      <circle cx="15.5" cy="13.5" r="2.1" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth={1.6} />
      <path d="M18.5 13.5h2.5m-1.2-1.3 1.3 1.3-1.3 1.3" strokeWidth={1.6} />
    </g>
  </svg>
);

/** 6. Paytm: Smartphone + QR scan frame + glowing scan beam sweep */
export const AnimatedPaytmIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <rect x="6" y="2.8" width="12" height="18.4" rx="2.4" />
    <path d="M9.5 8.5h1.8v1.8H9.5zM12.7 8.5h1.8v1.8h-1.8zM9.5 11.7h1.8v1.8H9.5zM12.7 11.7h1.8v1.8h-1.8z" strokeWidth={1.2} />
    <line
      x1="8"
      y1="11"
      x2="16"
      y2="11"
      stroke="currentColor"
      strokeWidth={2}
      className="fh-scan-beam"
    />
    <circle cx="12" cy="18" r="0.8" fill="currentColor" />
  </svg>
);

/** 7. Outstanding: Clock dial with spinning hands */
export const AnimatedClockIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="8.5" />
    <line
      x1="12"
      y1="12"
      x2="12"
      y2="7.2"
      stroke="currentColor"
      strokeWidth={2}
      className="fh-clock-hand"
    />
    <line x1="12" y1="12" x2="15.5" y2="14" strokeWidth={1.8} />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
  </svg>
);

/** 8. Expenses: Receipt/bill unfurling with crisp bounce */
export const AnimatedReceiptIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <g className="fh-receipt-sheet">
      <path d="M5 3.5h14v17l-2.3-1.5-2.3 1.5L12 19l-2.4 1.5L7.3 19 5 20.5v-17Z" />
      <line x1="8.5" y1="8.5" x2="15.5" y2="8.5" stroke="currentColor" strokeWidth={2} />
      <line x1="8.5" y1="12" x2="15.5" y2="12" />
      <line x1="8.5" y1="15.2" x2="12.5" y2="15.2" />
    </g>
  </svg>
);

/** 9. Denomination: Stacked currency notes fanning subtly */
export const AnimatedNotesIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <rect x="4.5" y="13.5" width="15" height="5.5" rx="1.2" opacity="0.65" />
    <rect x="3.5" y="9.5" width="16" height="6" rx="1.2" className="fh-note-mid" />
    <g className="fh-note-top">
      <rect x="3" y="5" width="16" height="7" rx="1.4" fill="currentColor" fillOpacity="0.14" />
      <circle cx="11" cy="8.5" r="1.7" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth={1.4} />
    </g>
  </svg>
);

/** 10. Settle: Shield/badge with celebratory pop + self-drawing checkmark */
export const AnimatedSettleIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <path
      d="M12 3.2 19 6.2v5.4c0 4.6-3 8.1-7 9.4-4-1.3-7-4.8-7-9.4V6.2l7-3Z"
      className="fh-shield-pop"
    />
    <path
      d="M8.8 12.2 11 14.4l4.6-4.8"
      stroke="currentColor"
      strokeWidth={2.4}
      className="fh-check-draw"
    />
  </svg>
);

/** 11. Settings / Pump Setup: Smooth rotating gear */
export const AnimatedGearIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <g className="fh-gear-spin">
      <path d="M12 2.8v2.2M12 19v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.8 12H5M19 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
      <circle cx="12" cy="12" r="4.8" />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth={1.4} />
    </g>
  </svg>
);

/** 12. Calculator: Bouncing keypad buttons */
export const AnimatedCalculatorIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <rect x="4.5" y="3" width="15" height="18" rx="2" />
    <rect x="7.5" y="5.8" width="9" height="3.4" rx="0.7" fill="currentColor" fillOpacity="0.25" />
    <circle cx="8.2" cy="13" r="1" fill="currentColor" className="fh-calc-key1" />
    <circle cx="12" cy="13" r="1" fill="currentColor" className="fh-calc-key2" />
    <circle cx="15.8" cy="13" r="1" fill="currentColor" className="fh-calc-key3" />
    <circle cx="8.2" cy="17" r="1" fill="currentColor" className="fh-calc-key2" />
    <circle cx="12" cy="17" r="1" fill="currentColor" className="fh-calc-key3" />
    <circle cx="15.8" cy="17" r="1" fill="currentColor" className="fh-calc-key1" />
  </svg>
);

/** 13. Demo / Guide: Open book with flipping page */
export const AnimatedBookIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <path d="M2.8 5.5h6.5a2.7 2.7 0 0 1 2.7 2.7v11.5a2 2 0 0 0-2-2H2.8v-12.2Z" />
    <path
      d="M21.2 5.5h-6.5A2.7 2.7 0 0 0 12 8.2v11.5a2 2 0 0 1 2-2h7.2V5.5Z"
      fill="currentColor"
      fillOpacity="0.18"
      className="fh-book-page"
    />
  </svg>
);

/** 14. Shift History: Spinning rewind arrow + clock dial */
export const AnimatedHistoryIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <g className="fh-history-rewind">
      <path d="M3.8 11a8.2 8.2 0 1 1 2.1 6.5" />
      <path d="M3.5 6.5V11h4.5" />
    </g>
    <path d="M12 8v4.2l2.8 1.6" stroke="currentColor" strokeWidth={2} />
  </svg>
);

/** 15. Fuel Price: Price tag gently swinging */
export const AnimatedTagIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <g className="fh-tag-swing">
      <path d="M12.2 3.5H5a1.5 1.5 0 0 0-1.5 1.5v7.2l8.5 8.5a1.8 1.8 0 0 0 2.5 0l6.2-6.2a1.8 1.8 0 0 0 0-2.5L12.2 3.5Z" />
      <circle cx="8" cy="8" r="1.3" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth={1.4} />
    </g>
  </svg>
);

/** 16. Voice Entry: Pulsing mic badge */
export const AnimatedMicIcon: React.FC<AnimatedIconProps> = ({
  className,
  active = false,
  trigger = 0,
}) => (
  <svg
    key={`${active ? 1 : 0}-${trigger}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={getSvgClass(className, active || trigger > 0)}
    aria-hidden="true"
  >
    <rect x="9" y="3.2" width="6" height="10" rx="3" fill="currentColor" fillOpacity="0.18" className="fh-mic-wave" />
    <path d="M5.5 10.5a6.5 6.5 0 0 0 13 0" className="fh-mic-wave" />
    <line x1="12" y1="17" x2="12" y2="20.5" />
    <line x1="9" y1="20.5" x2="15" y2="20.5" />
  </svg>
);
