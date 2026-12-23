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
  notifyEmail: "arivexstudio@gmail.com",
  availability: "Available for Projects",
  vision:
    "To empower businesses, creators, and students with next-generation websites, apps, and AI-powered visual storytelling",
  mission:
    "Delivering innovative, high-converting digital products, software solutions, and creative media under one roof"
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
  },
  {
    id: "thumbnail-design",
    title: "Thumbnail Design",
    category: "Photo Editing",
    description:
      "Scroll-stopping YouTube and social thumbnails crafted for maximum click-through rate and visual punch.",
    highlights: ["YouTube Thumbnails", "A/B Concepts", "High-CTR Visuals"],
    icon: "image"
  },
  {
    id: "landing-pages",
    title: "Landing Pages",
    category: "Websites & Apps",
    description:
      "Sleek, fast-loading campaign and product pages engineered to convert visitors into paying clients.",
    highlights: ["High-Converting Layouts", "Speed Optimized", "Lead Capture Flows"],
    icon: "layout"
  },
  {
    id: "website-redesign",
    title: "Website Redesign",
    category: "Websites & Apps",
    description:
      "Transforming outdated websites into modern, luxury, mobile-responsive digital experiences.",
    highlights: ["UI/UX Modernization", "Mobile Upgrade", "Performance Boost"],
    icon: "refresh"
  },
  {
    id: "pitch-decks",
    title: "PPT & Pitch Decks",
    category: "Websites & Apps",
    description:
      "Investor-ready presentations and business decks with sharp storytelling, charts, and cohesive branding.",
    highlights: ["Investor Pitch Decks", "Academic & Corporate PPT", "Custom Slide Systems"],
    icon: "presentation"
  },
  {
    id: "hackathon-projects",
    title: "Hackathon Projects",
    category: "Websites & Apps",
    description:
      "Complete software and app prototypes built rapidly for hackathons, demos, and student showcases.",
    highlights: ["Software & App Solutions", "Live Working Demos", "Demo Pitch Support"],
    icon: "trophy"
  },
  {
    id: "logo-design",
    title: "Logo Design",
    category: "Photo Editing",
    description:
      "Memorable, scalable brand marks and visual identities designed to stand out across digital and print.",
    highlights: ["Custom Brand Marks", "Dark & Light Variants", "Vector & PNG Files"],
    icon: "pen"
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
