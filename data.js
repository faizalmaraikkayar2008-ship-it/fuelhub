/**
 * ============================================================
 *  ARIVEX STUDIO — EASY EDIT CONFIG & CONTENT
 *  Update defaults here (or edit live via Admin Mode inside Settings).
 * ============================================================
 */

const ADMIN_PASSCODE = "arivex2026";

const AGENCY_CONFIG = {
  name: "Arivex Studio",
  // Default clickable Phone link (editable in Admin Mode)
  phoneNumber: "+910000000000",
  phoneDisplay: "+91 00000 00000",
  // Default Instagram ID / URL (editable in Admin Mode)
  instagramUrl: "https://instagram.com/your_instagram_id",
  instagramHandle: "@your_instagram_id",
  // Default email receiving FormSubmit inquiry notifications (editable in Admin Mode)
  notifyEmail: "your-email@gmail.com",
  availability: "Available for Projects"
};

const SERVICES = [
  {
    id: "web-app",
    title: "Web & App Development",
    category: "Websites & Apps",
    description:
      "Bespoke websites, dashboards, and iOS/Android apps built for speed, clarity, and lasting performance.",
    highlights: ["Responsive Websites", "Mobile Apps", "Custom Dashboards"],
    icon: "code"
  },
  {
    id: "ai-video",
    title: "AI Video Generation",
    category: "AI Videos",
    description:
      "Cinematic commercial films and product reveals directed end-to-end with Google Flow.",
    highlights: ["Google Flow Cinema", "Product Reveals", "Brand Teasers"],
    icon: "sparkles"
  },
  {
    id: "video-editing",
    title: "Video Editing",
    category: "Video Editing",
    description:
      "Precision cutting, filmic color grading, sound design, and high-retention social edits.",
    highlights: ["Color Grading", "Reels & Ads", "Sound Design"],
    icon: "film"
  },
  {
    id: "photo-editing",
    title: "Photo Editing",
    category: "Photo Editing",
    description:
      "Editorial retouching, luxury product compositing, and studio-grade color finishing.",
    highlights: ["Portrait Retouching", "Product Compositing", "Tone Grading"],
    icon: "aperture"
  }
];

const PORTFOLIO_CATEGORIES = [
  "All",
  "Websites & Apps",
  "AI Videos",
  "Video Editing",
  "Photo Editing"
];

/**
 * Add permanent projects here if desired (or use Admin Mode -> + Add Project in browser).
 */
const PORTFOLIO_ITEMS = [];

/**
 * Arivex Studio — 5-Member Collective
 */
const TEAM_MEMBERS = [
  {
    name: "Mohammed Faizal",
    monogram: "MF",
    role: "Web & App Development",
    focus: "Full-Stack Architecture & UI",
    icon: "code"
  },
  {
    name: "Jayapal",
    monogram: "JP",
    role: "Web & App Development",
    focus: "Mobile Apps & Systems",
    icon: "layers"
  },
  {
    name: "Rajashekar",
    monogram: "RS",
    role: "AI Video Generation",
    focus: "Google Flow Direction",
    icon: "sparkles"
  },
  {
    name: "Lingeshwaran",
    monogram: "LW",
    role: "Video Editing",
    focus: "Pacing, VFX & Grading",
    icon: "film"
  },
  {
    name: "Mothi",
    monogram: "MT",
    role: "Photo Editing",
    focus: "Retouching & Finishing",
    icon: "aperture"
  }
];
