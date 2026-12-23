/**
 * Arivex Studio — Mobile-App Luxury Multi-View Controller
 * - Zero WhatsApp: Phone (tel:) + Instagram ONLY
 * - FormSubmit AJAX direct email notifications (configurable in Admin Settings)
 * - Secret Admin-Only Mode (passcode: arivex2026) hides Edit / Add / Delete controls from visitors
 * - Full English / Tamil (தமிழ்) switcher
 */

const ICONS = {
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  briefcase: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  message: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
  "arrow-right": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  "arrow-up-right": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  code: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/></svg>`,
  layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4"/><path d="M19 17v4"/></svg>`,
  film: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>`,
  aperture: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="14.31" y1="8" x2="20.05" y2="17.94"/><line x1="9.69" y1="8" x2="21.17" y2="8"/><line x1="7.38" y1="12" x2="13.12" y2="2.06"/><line x1="9.69" y1="16" x2="3.95" y2="6.06"/><line x1="14.31" y1="16" x2="2.83" y2="16"/><line x1="16.62" y1="12" x2="10.88" y2="21.94"/></svg>`,
  folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path d="M12 10v6"/><path d="m9 13 3-3 3 3"/></svg>`,
  "more-vertical": `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
  "eye-off": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`,
  layout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  presentation: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
  pen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><circle cx="11" cy="11" r="2"/></svg>`
};

const THEME_STORAGE_KEY = "arivex_theme";

const VIEW_ORDER = ["home", "services", "portfolio", "team", "contact"];
const VIEW_STORAGE_KEY = "arivex_active_view";
const CONTACT_STORAGE_KEY = "arivex_contact_info";
const PROJECTS_STORAGE_KEY = "arivex_user_projects";
const LANG_STORAGE_KEY = "arivex_lang";
const ADMIN_SESSION_KEY = "arivex_admin_mode";
const ADMIN_PASS_STORAGE_KEY = "arivex_admin_passcode";
const INQUIRIES_STORAGE_KEY = "arivex_inquiries";
const sessionMediaCache = {};

let activeView = "home";
let viewLeaveTimer = null;
let currentLang = "en";
let isAdmin = false;

/* ============================================================
   FULL ENGLISH / TAMIL (தமிழ்) TRANSLATION DICTIONARY
   ============================================================ */
const I18N = {
  en: {
    navHome: "Home",
    navServices: "Services",
    navPortfolio: "Portfolio",
    navTeam: "Team",
    navContact: "Contact",
    settingsTitle: "Settings",
    languageLabel: "Language",
    themeLabel: "Theme",
    darkMode: "Dark",
    lightMode: "Light",
    aboutTitle: "About Arivex Studio",
    visionLabel: "Vision",
    visionText: "To empower businesses, creators, and students with next-generation websites, apps, and AI-powered visual storytelling",
    missionLabel: "Mission",
    missionText: "Delivering innovative, high-converting digital products, software solutions, and creative media under one roof",
    unlockingAdmin: "Unlocking Admin Mode...",
    qrTitle: "Website QR Code",
    downloadQr: "Download QR",
    adminAccess: "Admin Access",
    adminActive: "Admin Mode Active",
    notifyEmailLabel: "Admin Notification Email",
    clientInquiriesLabel: "Client Inquiries",
    markReadBtn: "Mark read",
    noInquiries: "No inquiries yet.",
    changePassLabel: "Change Admin Passcode",
    updatePassBtn: "Save New Passcode",
    passUpdated: "Passcode updated!",
    passTooShort: "Use at least 4 characters.",
    unlockBtn: "Unlock",
    saveEmailBtn: "Save Email",
    exitAdmin: "Exit Admin Mode",
    wrongPasscode: "Incorrect passcode.",
    emailSaved: "Notification email saved.",
    invalidEmail: "Enter a valid email address.",
    exploreServices: "Explore Services",
    servicesHeading: 'Our <span class="gold-gradient-text">Services</span>',
    portfolioHeading: 'Selected <span class="gold-gradient-text">Work</span>',
    teamHeading: 'The <span class="gold-gradient-text">Team</span>',
    contactHeading: 'Let’s Create <span class="gold-gradient-text">Together</span>',
    exploreCategory: "Explore Category",
    addProject: "Add Project",
    addProjectTitle: "Add New Project",
    projTitleLabel: "Project Title",
    projCategoryLabel: "Category",
    projDescLabel: "Description",
    projUrlLabel: "Website URL / Video Link (Optional)",
    projFileLabel: "Upload Image or Video Preview (Optional)",
    chooseFile: "Choose an image or video file...",
    saveProjectBtn: "Save Project",
    viewDetails: "View Details",
    openLink: "Open Link",
    inquireNow: "Inquire Now",
    noProjectsAll: "No projects yet",
    noProjectsIn: "No projects in",
    catAll: "All",
    catWeb: "Websites & Apps",
    catAi: "AI Videos",
    catEdit: "Video Editing",
    catPhoto: "Photo Editing",
    svcWebTitle: "Web & App Development",
    svcAiTitle: "AI Video Generation",
    svcEditTitle: "Video Editing",
    svcPhotoTitle: "Photo Editing",
    services: {
      "web-app": {
        title: "Web & App Development",
        desc: "Bespoke websites, dashboards, and iOS/Android apps built for speed, clarity, and lasting performance.",
        highlights: ["Responsive Websites", "Mobile Apps", "Custom Dashboards"]
      },
      "ai-video": {
        title: "AI Video Generation",
        desc: "Cinematic commercial films and product reveals directed end-to-end with Google Flow.",
        highlights: ["Google Flow Cinema", "Product Reveals", "Brand Teasers"]
      },
      "video-editing": {
        title: "Video Editing",
        desc: "Precision cutting, filmic color grading, sound design, and high-retention social edits.",
        highlights: ["Color Grading", "Reels & Ads", "Sound Design"]
      },
      "photo-editing": {
        title: "Photo Editing",
        desc: "Editorial retouching, luxury product compositing, and studio-grade color finishing.",
        highlights: ["Portrait Retouching", "Product Compositing", "Tone Grading"]
      },
      "thumbnail-design": {
        title: "Thumbnail Design",
        desc: "Scroll-stopping YouTube and social thumbnails crafted for maximum click-through rate and visual punch.",
        highlights: ["YouTube Thumbnails", "A/B Concepts", "High-CTR Visuals"]
      },
      "landing-pages": {
        title: "Landing Pages",
        desc: "Sleek, fast-loading campaign and product pages engineered to convert visitors into paying clients.",
        highlights: ["High-Converting Layouts", "Speed Optimized", "Lead Capture Flows"]
      },
      "website-redesign": {
        title: "Website Redesign",
        desc: "Transforming outdated websites into modern, luxury, mobile-responsive digital experiences.",
        highlights: ["UI/UX Modernization", "Mobile Upgrade", "Performance Boost"]
      },
      "pitch-decks": {
        title: "PPT & Pitch Decks",
        desc: "Investor-ready presentations and business decks with sharp storytelling, charts, and cohesive branding.",
        highlights: ["Investor Pitch Decks", "Academic & Corporate PPT", "Custom Slide Systems"]
      },
      "hackathon-projects": {
        title: "Hackathon Projects",
        desc: "Complete software and app prototypes built rapidly for hackathons, demos, and student showcases.",
        highlights: ["Software & App Solutions", "Live Working Demos", "Demo Pitch Support"]
      },
      "logo-design": {
        title: "Logo Design",
        desc: "Memorable, scalable brand marks and visual identities designed to stand out across digital and print.",
        highlights: ["Custom Brand Marks", "Dark & Light Variants", "Vector & PNG Files"]
      }
    },
    roles: {
      "Web & App Development": "Web & App Development",
      "AI Video Generation": "AI Video Generation",
      "Video Editing": "Video Editing",
      "Photo Editing": "Photo Editing"
    },
    focuses: {
      "Full-Stack Architecture & UI": "Full-Stack Architecture & UI",
      "Mobile Apps & Systems": "Mobile Apps & Systems",
      "Google Flow Direction": "Google Flow Direction",
      "Pacing, VFX & Grading": "Pacing, VFX & Grading",
      "Retouching & Finishing": "Retouching & Finishing"
    },
    labelPhone: "Phone",
    labelInstagram: "Instagram",
    labelPhoneNumber: "Phone Number",
    labelInstagramInput: "Instagram ID or URL",
    editBtn: "Edit",
    closeEditor: "Close",
    saveBtn: "Save",
    cancelBtn: "Cancel",
    savedStatus: "Contact info saved.",
    formName: "Name",
    formEmail: "Email",
    formService: "Service",
    formChooseService: "Choose service...",
    formBrief: "Brief",
    sendInquiry: "Send Inquiry",
    sendingInquiry: "Sending...",
    inquirySuccess: "Inquiry Sent! Our team will contact you shortly.",
    inquiryError: "Could not send right now. Please try calling or messaging on Instagram.",
    phName: "Your name",
    phEmail: "you@domain.com",
    phBrief: "Project scope & timeline...",
    phProjTitle: "e.g. Luxury Brand Launch",
    phProjDesc: "Briefly describe what you built or created..."
  },
  ta: {
    navHome: "முகப்பு",
    navServices: "சேவைகள்",
    navPortfolio: "படைப்புகள்",
    navTeam: "குழு",
    navContact: "தொடர்புக்கு",
    settingsTitle: "அமைப்புகள்",
    languageLabel: "மொழி",
    themeLabel: "தீம்",
    darkMode: "டார்க்",
    lightMode: "லைட்",
    aboutTitle: "Arivex Studio பற்றி",
    visionLabel: "நோக்கம் (Vision)",
    visionText: "நிறுவனங்கள், படைப்பாளர்கள் மற்றும் மாணவர்களுக்கு நவீன இணையதளங்கள், செயலிகள் மற்றும் AI காட்சி கதைசொல்லல் மூலம் வலுச்சேர்ப்பது",
    missionLabel: "பணி (Mission)",
    missionText: "புதுமையான, அதிக மாற்றம் தரும் டிஜிட்டல் தயாரிப்புகள், மென்பொருள் தீர்வுகள் மற்றும் படைப்பாற்றல் ஊடகங்களை ஒரே கூரையின் கீழ் வழங்குவது",
    unlockingAdmin: "நிர்வாக முறை திறக்கிறது...",
    qrTitle: "இணையதள QR குறியீடு",
    downloadQr: "QR பதிவிறக்கு",
    adminAccess: "நிர்வாக அணுகல்",
    adminActive: "நிர்வாக முறை இயக்கத்தில்",
    notifyEmailLabel: "அறிவிப்பு மின்னஞ்சல்",
    clientInquiriesLabel: "வாடிக்கையாளர் கோரிக்கைகள்",
    markReadBtn: "படித்ததாக குறி",
    noInquiries: "இன்னும் கோரிக்கைகள் இல்லை.",
    changePassLabel: "நிர்வாக கடவுச்சொல் மாற்றம்",
    updatePassBtn: "புதிய கடவுச்சொல்லைச் சேமி",
    passUpdated: "கடவுச்சொல் மாற்றப்பட்டது!",
    passTooShort: "குறைந்தது 4 எழுத்துகள் வேண்டும்.",
    unlockBtn: "திற",
    saveEmailBtn: "மின்னஞ்சலைச் சேமி",
    exitAdmin: "நிர்வாக முறையிலிருந்து வெளியேறு",
    wrongPasscode: "தவறான கடவுச்சொல்.",
    emailSaved: "அறிவிப்பு மின்னஞ்சல் சேமிக்கப்பட்டது.",
    invalidEmail: "சரியான மின்னஞ்சலை உள்ளிடவும்.",
    exploreServices: "சேவைகளைப் பார்க்க",
    servicesHeading: 'எங்கள் <span class="gold-gradient-text">சேவைகள்</span>',
    portfolioHeading: 'தேர்ந்தெடுத்த <span class="gold-gradient-text">படைப்புகள்</span>',
    teamHeading: 'எங்கள் <span class="gold-gradient-text">குழு</span>',
    contactHeading: 'இணைந்து <span class="gold-gradient-text">உருவாக்குவோம்</span>',
    exploreCategory: "பிரிவைப் பார்க்க",
    addProject: "திட்டத்தைச் சேர்க்க",
    addProjectTitle: "புதிய திட்டத்தைச் சேர்க்கவும்",
    projTitleLabel: "திட்டத்தின் பெயர்",
    projCategoryLabel: "பிரிவு",
    projDescLabel: "விளக்கம்",
    projUrlLabel: "இணையதள / வீடியோ இணைப்பு (விருப்பம்)",
    projFileLabel: "படம் அல்லது வீடியோ பதிவேற்றம் (விருப்பம்)",
    chooseFile: "படம் அல்லது வீடியோ கோப்பைத் தேர்ந்தெடுக்கவும்...",
    saveProjectBtn: "திட்டத்தைச் சேமி",
    viewDetails: "விவரங்கள்",
    openLink: "இணைப்பைத் திற",
    inquireNow: "தொடர்பு கொள்ள",
    noProjectsAll: "இன்னும் திட்டங்கள் இல்லை",
    noProjectsIn: "திட்டங்கள் இல்லை:",
    catAll: "அனைத்தும்",
    catWeb: "இணையதளங்கள் & செயலிகள்",
    catAi: "AI வீடியோக்கள்",
    catEdit: "வீடியோ எடிட்டிங்",
    catPhoto: "ஃபோட்டோ எடிட்டிங்",
    svcWebTitle: "இணையதளம் & செயலி உருவாக்கம்",
    svcAiTitle: "AI வீடியோ உருவாக்கம்",
    svcEditTitle: "வீடியோ எடிட்டிங்",
    svcPhotoTitle: "ஃபோட்டோ எடிட்டிங்",
    services: {
      "web-app": {
        title: "இணையதளம் & செயலி உருவாக்கம்",
        desc: "வேகமான, நவீன இணையதளங்கள், டாஷ்போர்டுகள் மற்றும் iOS/Android செயலிகளை வடிவமைத்து உருவாக்குகிறோம்.",
        highlights: ["பதிலளிக்கக்கூடிய இணையதளங்கள்", "மொபைல் செயலிகள்", "தனிப்பயன் டாஷ்போர்டுகள்"]
      },
      "ai-video": {
        title: "AI வீடியோ உருவாக்கம்",
        desc: "Google Flow மூலம் சினிமா தர விளம்பரப் படங்கள் மற்றும் தயாரிப்பு அறிமுக வீடியோக்களை உருவாக்குகிறோம்.",
        highlights: ["Google Flow சினிமா", "தயாரிப்பு அறிமுகம்", "பிராண்ட் டீசர்கள்"]
      },
      "video-editing": {
        title: "வீடியோ எடிட்டிங்",
        desc: "துல்லியமான கட்டிங், சினிமா வண்ணத் திருத்தம், ஒலி வடிவமைப்பு மற்றும் கவரும் சமூக ஊடக எடிட்கள்.",
        highlights: ["வண்ணத் திருத்தம்", "ரீல்ஸ் & விளம்பரங்கள்", "ஒலி வடிவமைப்பு"]
      },
      "photo-editing": {
        title: "ஃபோட்டோ எடிட்டிங்",
        desc: "தொழில்முறை புகைப்படச் சீரமைப்பு, தயாரிப்பு வடிவமைப்பு மற்றும் ஸ்டுடியோ தர வண்ண மெருகூட்டல்.",
        highlights: ["போர்ட்ரெய்ட் ரீடச்சிங்", "தயாரிப்பு வடிவமைப்பு", "வண்ண மெருகூட்டல்"]
      },
      "thumbnail-design": {
        title: "தம்ப்நெயில் வடிவமைப்பு",
        desc: "அதிக கிளிக்குகளைப் பெறும் YouTube மற்றும் சமூக ஊடக தம்ப்நெயில் வடிவமைப்புகள்.",
        highlights: ["YouTube தம்ப்நெயில்", "A/B வடிவமைப்பு", "உயர் CTR காட்சிகள்"]
      },
      "landing-pages": {
        title: "லேண்டிங் பக்கங்கள்",
        desc: "பார்வையாளர்களை வாடிக்கையாளர்களாக மாற்றும் வேகமான, நவீன பிரச்சார இணையப் பக்கங்கள்.",
        highlights: ["உயர் மாற்ற வடிவமைப்பு", "வேகமான செயல்திறன்", "லீட் சேகரிப்பு"]
      },
      "website-redesign": {
        title: "இணையதள மறுவடிவமைப்பு",
        desc: "பழைய இணையதளங்களை நவீன, மொபைல்-நட்பு ஆடம்பர அனுபவங்களாக மாற்றுகிறோம்.",
        highlights: ["UI/UX புதுப்பிப்பு", "மொபைல் மேம்பாடு", "வேக மேம்பாடு"]
      },
      "pitch-decks": {
        title: "PPT & பிட்ச் டெக்",
        desc: "முதலீட்டாளர் மற்றும் வணிக விளக்கக்காட்சிகளைத் தெளிவான கதைசொல்லலுடன் வடிவமைக்கிறோம்.",
        highlights: ["பிட்ச் டெக்குகள்", "நிறுவன PPT", "தனிப்பயன் ஸ்லைடுகள்"]
      },
      "hackathon-projects": {
        title: "ஹேக்கத்தான் திட்டங்கள்",
        desc: "ஹேக்கத்தான் மற்றும் மாணவர் காட்சிகளுக்கான முழுமையான மென்பொருள் & செயலி தீர்வுகள்.",
        highlights: ["மென்பொருள் & செயலி தீர்வுகள்", "நேரடி டெமோக்கள்", "பிட்ச் ஆதரவு"]
      },
      "logo-design": {
        title: "லோகோ வடிவமைப்பு",
        desc: "டிஜிட்டல் மற்றும் அச்சு ஊடகங்களில் தனித்து நிற்கும் நினைவுகூரக்கூடிய பிராண்ட் சின்னங்கள்.",
        highlights: ["தனிப்பயன் லோகோ", "டார்க் & லைட் பதிப்புகள்", "வெக்டர் & PNG"]
      }
    },
    roles: {
      "Web & App Development": "இணையதளம் & செயலி உருவாக்கம்",
      "AI Video Generation": "AI வீடியோ உருவாக்கம்",
      "Video Editing": "வீடியோ எடிட்டிங்",
      "Photo Editing": "ஃபோட்டோ எடிட்டிங்"
    },
    focuses: {
      "Full-Stack Architecture & UI": "ஃபுல்-ஸ்டாக் & UI வடிவமைப்பு",
      "Mobile Apps & Systems": "மொபைல் செயலிகள் & சிஸ்டம்ஸ்",
      "Google Flow Direction": "Google Flow இயக்கம்",
      "Pacing, VFX & Grading": "எடிட்டிங், VFX & கலர் கிரேடிங்",
      "Retouching & Finishing": "ரீடச்சிங் & ஃபினிஷிங்"
    },
    labelPhone: "தொலைபேசி",
    labelInstagram: "இன்ஸ்டாகிராம்",
    labelPhoneNumber: "தொலைபேசி எண்",
    labelInstagramInput: "இன்ஸ்டாகிராம் ID அல்லது இணைப்பு",
    editBtn: "திருத்து",
    closeEditor: "மூடு",
    saveBtn: "சேமி",
    cancelBtn: "ரத்து",
    savedStatus: "தொடர்பு விவரங்கள் சேமிக்கப்பட்டன.",
    formName: "பெயர்",
    formEmail: "மின்னஞ்சல்",
    formService: "சேவை",
    formChooseService: "சேவையைத் தேர்ந்தெடுக்கவும்...",
    formBrief: "விவரம்",
    sendInquiry: "செய்தி அனுப்பவும்",
    sendingInquiry: "அனுப்புகிறது...",
    inquirySuccess: "கோரிக்கை அனுப்பப்பட்டது! எங்கள் குழு விரைவில் உங்களைத் தொடர்பு கொள்ளும்.",
    inquiryError: "தற்போது அனுப்ப முடியவில்லை. தொலைபேசி அல்லது இன்ஸ்டாகிராம் மூலம் தொடர்பு கொள்ளவும்.",
    phName: "உங்கள் பெயர்",
    phEmail: "you@domain.com",
    phBrief: "திட்ட விவரம் மற்றும் கால அவகாசம்...",
    phProjTitle: "எ.கா. பிராண்ட் அறிமுக இணையதளம்",
    phProjDesc: "உங்கள் திட்டத்தைப் பற்றி சுருக்கமாக எழுதுங்கள்..."
  }
};

function t(key) {
  return (I18N[currentLang] && I18N[currentLang][key]) || I18N.en[key] || key;
}

function getCategoryLabel(cat) {
  const map = {
    "All": "catAll",
    "Websites & Apps": "catWeb",
    "AI Videos": "catAi",
    "Video Editing": "catEdit",
    "Photo Editing": "catPhoto"
  };
  return t(map[cat] || cat);
}

/* ============================================================
   SECRET ADMIN-ONLY MODE (Passcode Saved in localStorage)
   ============================================================ */
function getAdminPasscode() {
  try {
    return localStorage.getItem(ADMIN_PASS_STORAGE_KEY) || ADMIN_PASSCODE;
  } catch {
    return ADMIN_PASSCODE;
  }
}

function saveAdminPasscode(newPass) {
  try {
    localStorage.setItem(ADMIN_PASS_STORAGE_KEY, newPass);
  } catch { /* ignore */ }
}

function readAdminSession() {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
  } catch {
    return false;
  }
}

/* ============================================================
   ADMIN CLIENT INQUIRIES INBOX (localStorage + Unread Badge)
   ============================================================ */
function loadInquiries() {
  try {
    const raw = localStorage.getItem(INQUIRIES_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveInquiries(list) {
  try {
    localStorage.setItem(INQUIRIES_STORAGE_KEY, JSON.stringify(list));
  } catch { /* ignore */ }
}

function addInquiryToInbox(data) {
  const list = loadInquiries();
  list.unshift({
    id: `inq-${Date.now()}`,
    name: data.name,
    email: data.email,
    service: data.service,
    details: data.details,
    timestamp: new Date().toLocaleString([], {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    }),
    read: false
  });
  saveInquiries(list);
  renderAdminInbox();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderAdminInbox() {
  const navBadge = document.getElementById("navUnreadBadge");
  const inboxCount = document.getElementById("inboxUnreadCount");
  const markBtn = document.getElementById("markAllReadBtn");
  const listEl = document.getElementById("adminInboxList");

  const items = loadInquiries();
  const unread = items.filter((i) => !i.read).length;

  // Unread badges are strictly visible ONLY when Admin Mode is unlocked
  if (navBadge) {
    navBadge.textContent = unread > 99 ? "99+" : String(unread);
    navBadge.hidden = !isAdmin || unread === 0;
  }
  if (inboxCount) {
    inboxCount.textContent = String(unread);
    inboxCount.hidden = !isAdmin || unread === 0;
  }
  if (markBtn) {
    markBtn.hidden = !isAdmin || unread === 0;
  }

  if (!listEl) return;
  if (!isAdmin) {
    listEl.innerHTML = "";
    return;
  }

  if (!items.length) {
    listEl.innerHTML = `<div class="inbox-empty">${t("noInquiries")}</div>`;
    return;
  }

  listEl.innerHTML = items
    .map(
      (inq) => `
      <div class="inbox-item${inq.read ? "" : " unread"}">
        <button type="button" class="inbox-del-btn" data-inq-del="${inq.id}" aria-label="Delete inquiry">&times;</button>
        <div class="inbox-item-top">
          <span class="inbox-name">${escapeHtml(inq.name)}</span>
          <span class="inbox-time">${escapeHtml(inq.timestamp)}</span>
        </div>
        <span class="inbox-service">${escapeHtml(inq.service)}</span>
        <p class="inbox-msg">${escapeHtml(inq.details)}</p>
        <a href="mailto:${encodeURIComponent(inq.email)}" class="inbox-email">${escapeHtml(inq.email)}</a>
      </div>`
    )
    .join("");

  listEl.querySelectorAll("[data-inq-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!isAdmin) return;
      const id = btn.getAttribute("data-inq-del");
      saveInquiries(loadInquiries().filter((item) => item.id !== id));
      renderAdminInbox();
    });
  });
}

function setAdminMode(enabled) {
  isAdmin = Boolean(enabled);
  try {
    if (isAdmin) sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
    else sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch { /* ignore */ }

  const lockBox = document.getElementById("adminLockBox");
  const activeBox = document.getElementById("adminActiveBox");
  const editToggle = document.getElementById("editContactToggle");
  const editor = document.getElementById("contactEditor");
  const displayList = document.getElementById("contactDisplayList");
  const emailInput = document.getElementById("adminNotifyEmail");

  if (lockBox) lockBox.hidden = isAdmin;
  if (activeBox) activeBox.hidden = !isAdmin;
  if (editToggle) editToggle.hidden = !isAdmin;

  if (isAdmin && emailInput) {
    emailInput.value = loadContactInfo().notifyEmail;
  }

  if (!isAdmin) {
    if (editor) editor.hidden = true;
    if (displayList) displayList.hidden = false;
    if (editToggle) editToggle.setAttribute("aria-expanded", "false");
    closeAddProjectModal();
  }

  // Re-render Portfolio & Admin Inbox so badges/controls strictly obey Admin Mode
  renderPortfolioContent();
  renderAdminInbox();
}

function initAdminAccess() {
  const unlockForm = document.getElementById("adminUnlockForm");
  const passInput = document.getElementById("adminPasscodeInput");
  const errorEl = document.getElementById("adminError");
  const emailForm = document.getElementById("adminEmailForm");
  const emailInput = document.getElementById("adminNotifyEmail");
  const emailStatus = document.getElementById("adminEmailStatus");
  const passForm = document.getElementById("adminPassForm");
  const newPassInput = document.getElementById("newPasscodeInput");
  const passStatus = document.getElementById("adminPassStatus");
  const markReadBtn = document.getElementById("markAllReadBtn");
  const exitBtn = document.getElementById("exitAdminBtn");

  markReadBtn?.addEventListener("click", () => {
    if (!isAdmin) return;
    const updated = loadInquiries().map((item) => ({ ...item, read: true }));
    saveInquiries(updated);
    renderAdminInbox();
  });

  unlockForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const entered = (passInput?.value || "").trim();
    if (entered === getAdminPasscode()) {
      if (errorEl) errorEl.textContent = "";
      if (passInput) passInput.value = "";
      // Smooth 1-second refresh/transition animation before unlocking Admin Mode
      const overlay = document.getElementById("adminTransitionOverlay");
      if (overlay) {
        overlay.hidden = false;
        overlay.setAttribute("aria-hidden", "false");
        setTimeout(() => {
          overlay.hidden = true;
          overlay.setAttribute("aria-hidden", "true");
          setAdminMode(true);
        }, 1000);
      } else {
        setAdminMode(true);
      }
    } else {
      if (errorEl) errorEl.textContent = t("wrongPasscode");
      if (passInput) passInput.value = "";
    }
  });

  passForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    const nextPass = (newPassInput?.value || "").trim();
    if (nextPass.length < 4) {
      if (passStatus) passStatus.textContent = t("passTooShort");
      return;
    }
    saveAdminPasscode(nextPass);
    if (newPassInput) newPassInput.value = "";
    if (passStatus) {
      passStatus.textContent = t("passUpdated");
      setTimeout(() => { passStatus.textContent = ""; }, 3000);
    }
  });

  emailForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = (emailInput?.value || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      if (emailStatus) emailStatus.textContent = t("invalidEmail");
      return;
    }
    const info = loadContactInfo();
    info.notifyEmail = val;
    saveContactInfo(info);
    if (emailStatus) {
      emailStatus.textContent = t("emailSaved");
      setTimeout(() => { emailStatus.textContent = ""; }, 3000);
    }
  });

  exitBtn?.addEventListener("click", () => {
    setAdminMode(false);
  });

  setAdminMode(readAdminSession());
}

/* ============================================================
   CONTACT INFO — Phone (tel:) & Instagram + Notification Email
   ============================================================ */
function loadContactInfo() {
  const defaults = {
    phone: AGENCY_CONFIG.phoneDisplay || AGENCY_CONFIG.phoneNumber || "+91 00000 00000",
    instagram: AGENCY_CONFIG.instagramHandle || "@your_instagram_id",
    notifyEmail: AGENCY_CONFIG.notifyEmail || "your-email@gmail.com"
  };
  try {
    const raw = localStorage.getItem(CONTACT_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      phone: parsed.phone || defaults.phone,
      instagram: parsed.instagram || defaults.instagram,
      notifyEmail: parsed.notifyEmail || defaults.notifyEmail
    };
  } catch {
    return defaults;
  }
}

function saveContactInfo(info) {
  try {
    localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify(info));
  } catch { /* ignore */ }
}

function normalizeInstagram(input) {
  const clean = (input || "").trim();
  if (!clean) {
    return { handle: "@your_instagram_id", url: "https://instagram.com/your_instagram_id" };
  }
  if (/^https?:\/\//i.test(clean)) {
    const match = clean.match(/instagram\.com\/([^/?#]+)/i);
    return { handle: match ? `@${match[1]}` : clean, url: clean };
  }
  const handle = clean.replace(/^@/, "").replace(/\s+/g, "");
  return { handle: `@${handle}`, url: `https://instagram.com/${handle}` };
}

function applyContactLinks() {
  const info = loadContactInfo();
  const ig = normalizeInstagram(info.instagram);
  const telHref = `tel:${(info.phone || "").replace(/[^\d+]/g, "")}`;

  document.querySelectorAll(".js-phone-link").forEach((a) => a.setAttribute("href", telHref));
  document.querySelectorAll(".js-instagram-link").forEach((a) => a.setAttribute("href", ig.url));

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setText("phoneDisplay", info.phone);
  setText("footerPhone", info.phone);
  setText("instagramHandle", ig.handle);
  setText("footerInstagram", ig.handle);
  setText("currentYear", new Date().getFullYear());
}

function initContactEditor() {
  const toggleBtn = document.getElementById("editContactToggle");
  const toggleLabel = document.getElementById("editToggleLabel");
  const displayList = document.getElementById("contactDisplayList");
  const editor = document.getElementById("contactEditor");
  const cancelBtn = document.getElementById("cancelEditContact");
  const status = document.getElementById("contactSaveStatus");

  const inputPhone = document.getElementById("editPhone");
  const inputIg = document.getElementById("editInstagram");
  if (!toggleBtn || !editor || !displayList) return;

  const setEditing = (isEditing) => {
    displayList.hidden = isEditing;
    editor.hidden = !isEditing;
    toggleBtn.setAttribute("aria-expanded", String(isEditing));
    if (toggleLabel) toggleLabel.textContent = isEditing ? t("closeEditor") : t("editBtn");
    if (isEditing) {
      const info = loadContactInfo();
      inputPhone.value = info.phone;
      inputIg.value = info.instagram;
      if (status) status.textContent = "";
    }
  };

  setEditing(false);

  toggleBtn.addEventListener("click", () => {
    if (!isAdmin) return;
    setEditing(editor.hidden);
  });
  cancelBtn?.addEventListener("click", () => setEditing(false));

  editor.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    const current = loadContactInfo();
    const updated = {
      phone: inputPhone.value.trim() || "+91 00000 00000",
      instagram: inputIg.value.trim() || "@your_instagram_id",
      notifyEmail: current.notifyEmail
    };
    saveContactInfo(updated);
    applyContactLinks();
    setEditing(false);
    if (status) {
      status.textContent = t("savedStatus");
      setTimeout(() => { status.textContent = ""; }, 3200);
    }
  });
}

/* ============================================================
   PASSWORD SHOW / HIDE EYE TOGGLE & LUXURY TOAST
   ============================================================ */
function initPasswordEyeToggles() {
  document.querySelectorAll("[data-toggle-pass]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-toggle-pass");
      const input = document.getElementById(targetId);
      if (!input) return;
      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      btn.setAttribute("aria-pressed", String(!showing));
      btn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
      btn.innerHTML = showing ? ICONS.eye : ICONS["eye-off"];
    });
  });
}

let toastTimer = null;
function showInquiryToast(message, isError = false) {
  const toast = document.getElementById("inquiryToast");
  const textEl = document.getElementById("inquiryToastText");
  if (!toast || !textEl) return;
  textEl.textContent = message;
  toast.classList.toggle("is-error", isError);
  toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 4200);
}

/* ============================================================
   DARK / LIGHT THEME TOGGLE & DYNAMIC LOGO SWITCHING
   ============================================================ */
function applyTheme(mode) {
  const theme = mode === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", theme);
  try { localStorage.setItem(THEME_STORAGE_KEY, theme); } catch { /* ignore */ }

  document.querySelectorAll(".theme-opt").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-theme-mode") === theme);
  });

  // Switch navbar & footer logos dynamically (with graceful fallback to logo.png)
  const logoSrc = theme === "light" ? "logo-light.png" : "logo-dark.png";
  document.querySelectorAll(".js-brand-logo").forEach((img) => {
    img.dataset.fb = "";
    img.setAttribute("src", logoSrc);
  });
}

function initThemeSwitcher() {
  document.querySelectorAll(".theme-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyTheme(btn.getAttribute("data-theme-mode"));
    });
  });

  let saved = "dark";
  try { saved = localStorage.getItem(THEME_STORAGE_KEY) || "dark"; } catch { /* ignore */ }
  applyTheme(saved);
}

/* ============================================================
   SYNC CONTACT SERVICE DROPDOWN WITH ALL 10 SERVICES
   ============================================================ */
function populateServiceSelect() {
  const select = document.getElementById("serviceSelect");
  if (!select) return;
  const previous = select.value;
  const optionsHtml = SERVICES.map((service) => {
    const loc = (I18N[currentLang] && I18N[currentLang].services[service.id]) || null;
    const label = loc ? loc.title : service.title;
    return `<option value="${service.title}">${label}</option>`;
  }).join("");
  select.innerHTML = `<option value="" disabled ${previous ? "" : "selected"}>${t("formChooseService")}</option>${optionsHtml}`;
  if (previous) select.value = previous;
}

/* ============================================================
   LANGUAGE & SETTINGS PANEL
   ============================================================ */
function applyLanguage(lang) {
  currentLang = lang === "ta" ? "ta" : "en";
  document.documentElement.lang = currentLang;
  try { localStorage.setItem(LANG_STORAGE_KEY, currentLang); } catch { /* ignore */ }

  document.querySelectorAll(".lang-opt").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-lang") === currentLang);
  });

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const val = t(key);
    if (typeof val === "string") el.textContent = val;
  });

  const setHtml = (id, html) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  };
  setHtml("servicesHeading", t("servicesHeading"));
  setHtml("portfolioHeading", t("portfolioHeading"));
  setHtml("teamHeading", t("teamHeading"));
  setHtml("contactHeading", t("contactHeading"));

  const setPh = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.setAttribute("placeholder", val);
  };
  setPh("clientName", t("phName"));
  setPh("clientEmail", t("phEmail"));
  setPh("projectDetails", t("phBrief"));
  setPh("projTitle", t("phProjTitle"));
  setPh("projDesc", t("phProjDesc"));

  renderServices();
  populateServiceSelect();
  renderFilterTabs();
  renderPortfolioContent();
  renderTeam();
  renderAdminInbox();
}

/* ============================================================
   WEBSITE QR CODE (Scannable Canvas + PNG Download)
   ============================================================ */
function getShareableSiteUrl() {
  return window.location.href.split("#")[0];
}

function initWebsiteQrCode() {
  const container = document.getElementById("qrContainer");
  const urlLabel = document.getElementById("qrUrlText");
  const downloadBtn = document.getElementById("downloadQrBtn");
  if (!container) return;

  const siteUrl = getShareableSiteUrl();
  if (urlLabel) urlLabel.textContent = siteUrl;

  const renderQr = () => {
    container.innerHTML = "";
    if (typeof window.QRCode === "function") {
      new window.QRCode(container, {
        text: siteUrl,
        width: 128,
        height: 128,
        colorDark: "#0b0a08",
        colorLight: "#ffffff",
        correctLevel: window.QRCode.CorrectLevel.M
      });
    } else {
      // Fallback API image if CDN isn't loaded yet / offline
      const img = document.createElement("img");
      img.alt = "Arivex Studio QR Code";
      img.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(siteUrl)}`;
      container.appendChild(img);
    }
  };

  renderQr();
  window.addEventListener("load", renderQr, { once: true });

  downloadBtn?.addEventListener("click", () => {
    const canvas = container.querySelector("canvas");
    const img = container.querySelector("img");
    if (canvas) {
      const link = document.createElement("a");
      link.download = "arivex-studio-qr.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    } else if (img && img.src) {
      const link = document.createElement("a");
      link.download = "arivex-studio-qr.png";
      link.href = img.src;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.click();
    }
  });
}

function initSettingsMenu() {
  const wrap = document.getElementById("settingsWrap");
  const btn = document.getElementById("settingsBtn");
  const panel = document.getElementById("settingsPanel");

  const setOpen = (open) => {
    btn?.setAttribute("aria-expanded", String(open));
    panel?.classList.toggle("open", open);
    panel?.setAttribute("aria-hidden", String(!open));
  };

  btn?.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(!panel.classList.contains("open"));
  });

  document.addEventListener("click", (e) => {
    if (wrap && !wrap.contains(e.target)) setOpen(false);
  });

  document.querySelectorAll(".lang-opt").forEach((opt) => {
    opt.addEventListener("click", () => {
      applyLanguage(opt.getAttribute("data-lang"));
    });
  });

  let saved = "en";
  try { saved = localStorage.getItem(LANG_STORAGE_KEY) || "en"; } catch { /* ignore */ }
  applyLanguage(saved);
}

/* ============================================================
   ANTI-COPY PROTECTION
   ============================================================ */
function initAntiCopyProtection() {
  const isEditable = (target) =>
    target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

  document.addEventListener("copy", (e) => { if (!isEditable(e.target)) e.preventDefault(); });
  document.addEventListener("cut", (e) => { if (!isEditable(e.target)) e.preventDefault(); });
  document.addEventListener("dragstart", (e) => { if (!isEditable(e.target)) e.preventDefault(); });
  document.addEventListener("contextmenu", (e) => { if (!isEditable(e.target)) e.preventDefault(); });
  document.addEventListener("keydown", (e) => {
    if (isEditable(e.target)) return;
    if ((e.ctrlKey || e.metaKey) && ["c", "x", "a", "u", "s"].includes(e.key.toLowerCase())) {
      e.preventDefault();
    }
  });
}

/* ============================================================
   ICONS & CLICK-ONLY LIQUID RIPPLE
   ============================================================ */
function hydrateIcons() {
  document.querySelectorAll("[data-icon]").forEach((el) => {
    const key = el.getAttribute("data-icon");
    if (ICONS[key]) el.innerHTML = ICONS[key];
  });
}

function bindClickRipples(scope = document) {
  scope.querySelectorAll(".ripple-btn").forEach((el) => {
    if (el.dataset.rippleBound === "true") return;
    el.dataset.rippleBound = "true";

    el.addEventListener("click", (e) => {
      const rect = el.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2;

      const wave = document.createElement("span");
      wave.className = "click-ripple";
      wave.style.width = `${size}px`;
      wave.style.height = `${size}px`;
      wave.style.left = `${x}px`;
      wave.style.top = `${y}px`;
      el.appendChild(wave);
      wave.addEventListener("animationend", () => wave.remove());
    });
  });
}

/* ============================================================
   REFRESH-SAFE VIEW SWITCHER + GOLDEN SPARKLE BURST
   ============================================================ */
function triggerViewSweep() {
  const sweep = document.getElementById("viewSweep");
  if (!sweep) return;
  sweep.classList.remove("run");
  void sweep.offsetWidth;
  sweep.classList.add("run");
}

function saveActiveView(viewName) {
  try { sessionStorage.setItem(VIEW_STORAGE_KEY, viewName); } catch { /* ignore */ }
}

function readSavedView() {
  const hash = (window.location.hash || "").replace("#", "").toLowerCase();
  if (VIEW_ORDER.includes(hash)) return hash;
  try {
    const saved = sessionStorage.getItem(VIEW_STORAGE_KEY);
    if (saved && VIEW_ORDER.includes(saved)) return saved;
  } catch { /* ignore */ }
  return "home";
}

function switchView(targetView, { animate = true } = {}) {
  if (!VIEW_ORDER.includes(targetView)) return;
  if (targetView === activeView && animate) return;

  const prevPanel = document.querySelector(`.view-panel[data-view="${activeView}"]`);
  const nextPanel = document.querySelector(`.view-panel[data-view="${targetView}"]`);
  if (!nextPanel) return;

  if (animate) triggerViewSweep();

  if (viewLeaveTimer) {
    clearTimeout(viewLeaveTimer);
    document.querySelectorAll(".view-panel.is-leaving").forEach((el) => el.classList.remove("is-leaving"));
  }

  if (prevPanel && prevPanel !== nextPanel) {
    prevPanel.classList.remove("is-active");
    prevPanel.setAttribute("aria-hidden", "true");
    if (animate) {
      prevPanel.classList.add("is-leaving");
      viewLeaveTimer = setTimeout(() => prevPanel.classList.remove("is-leaving"), 400);
    }
  }

  const nextScroller = nextPanel.querySelector(".view-scroll");
  if (nextScroller) nextScroller.scrollTop = 0;

  activeView = targetView;
  document.body.setAttribute("data-active-view", targetView);
  saveActiveView(targetView);

  nextPanel.classList.remove("is-leaving");
  nextPanel.classList.add("is-active");
  nextPanel.setAttribute("aria-hidden", "false");

  document.querySelectorAll(".app-tab, .desktop-nav-link").forEach((el) => {
    el.classList.toggle("active", el.getAttribute("data-view-target") === targetView);
  });
}

function spawnNavSparkleBurst(tabEl) {
  if (!tabEl) return;
  tabEl.querySelector(".nav-sparkle-burst")?.remove();

  const burst = document.createElement("span");
  burst.className = "nav-sparkle-burst";
  burst.setAttribute("aria-hidden", "true");

  const core = document.createElement("span");
  core.className = "spark-core";
  burst.appendChild(core);

  const count = 14;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const dist = 24 + Math.random() * 28;
    const tx = (Math.cos(angle) * dist).toFixed(1);
    const ty = (Math.sin(angle) * dist).toFixed(1);
    const sz = i % 3 === 0 ? 7 : 3.5 + Math.random() * 2.5;

    spark.className = i % 3 === 0 ? "spark spark-star" : "spark";
    spark.style.setProperty("--tx", `${tx}px`);
    spark.style.setProperty("--ty", `${ty}px`);
    spark.style.setProperty("--sz", `${sz.toFixed(1)}px`);
    spark.style.setProperty("--delay", `${Math.floor(Math.random() * 65)}ms`);
    spark.style.setProperty("--rot", `${Math.floor(60 + Math.random() * 140)}deg`);
    burst.appendChild(spark);
  }

  tabEl.appendChild(burst);
  setTimeout(() => burst.remove(), 880);
}

function initViewSwitcher() {
  document.querySelectorAll("[data-view-target]").forEach((trigger) => {
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      const target = trigger.getAttribute("data-view-target");
      if (!target) return;
      if (trigger.classList.contains("app-tab") || trigger.classList.contains("desktop-nav-link")) {
        spawnNavSparkleBurst(trigger);
      }
      switchView(target);
    });
  });

  const initialView = readSavedView();
  if (initialView !== "home") switchView(initialView, { animate: false });
}

/* ============================================================
   SERVICES
   ============================================================ */
function renderServices() {
  const grid = document.getElementById("servicesGrid");
  if (!grid) return;

  grid.innerHTML = SERVICES.map((service, idx) => {
    const loc = (I18N[currentLang] && I18N[currentLang].services[service.id]) || null;
    const title = loc ? loc.title : service.title;
    const desc = loc ? loc.desc : service.description;
    const highlights = loc ? loc.highlights : service.highlights;
    return `
    <article class="service-card" style="--d: ${60 + idx * 90}ms">
      <div class="service-icon" aria-hidden="true">${ICONS[service.icon] || ICONS.sparkles}</div>
      <h3 class="service-title">${title}</h3>
      <p class="service-desc">${desc}</p>
      <ul class="service-list">
        ${highlights.map((item) => `<li>${item}</li>`).join("")}
      </ul>
      <button type="button" class="service-link" data-filter-jump="${service.category}">
        <span>${t("exploreCategory")}</span>
        ${ICONS["arrow-right"]}
      </button>
    </article>`;
  }).join("");

  grid.querySelectorAll("[data-filter-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.getAttribute("data-filter-jump");
      if (cat) setActiveCategory(cat);
      switchView("portfolio");
    });
  });
}

/* ============================================================
   PORTFOLIO (Add / Delete Strictly Admin-Only)
   ============================================================ */
let activeCategory = "All";

function loadUserProjects() {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveUserProjects(list) {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

function getAllPortfolioItems() {
  return [...loadUserProjects(), ...PORTFOLIO_ITEMS];
}

function getMediaSrc(item) {
  if (item.mediaType === "session-video" && sessionMediaCache[item.id]) {
    return sessionMediaCache[item.id];
  }
  return item.mediaData || item.image || "";
}

function renderFilterTabs() {
  const tabsEl = document.getElementById("filterTabs");
  if (!tabsEl) return;

  tabsEl.innerHTML = PORTFOLIO_CATEGORIES.map((category) => {
    const isActive = category === activeCategory;
    return `
      <button
        type="button"
        class="filter-tab${isActive ? " active" : ""}"
        role="tab"
        aria-selected="${isActive}"
        data-category="${category}"
      >${getCategoryLabel(category)}</button>`;
  }).join("");

  tabsEl.querySelectorAll(".filter-tab").forEach((btn) => {
    btn.addEventListener("click", () => setActiveCategory(btn.getAttribute("data-category")));
  });
}

function setActiveCategory(category) {
  activeCategory = category;
  document.querySelectorAll(".filter-tab").forEach((btn) => {
    const isActive = btn.getAttribute("data-category") === category;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });
  renderPortfolioContent();
}

function renderPortfolioContent() {
  const container = document.getElementById("portfolioContent");
  const actionBar = document.getElementById("categoryActionBar");
  if (!container) return;

  // '+ Add Project' bar appears ONLY inside specific category tabs AND ONLY in Admin Mode
  if (actionBar) {
    if (!isAdmin || activeCategory === "All") {
      actionBar.hidden = true;
      actionBar.innerHTML = "";
    } else {
      actionBar.hidden = false;
      actionBar.innerHTML = `
        <span class="category-action-label">${getCategoryLabel(activeCategory)}</span>
        <button type="button" class="btn btn-gold btn-sm ripple-btn" id="categoryAddBtn">
          <span class="btn-icon" aria-hidden="true">${ICONS.plus}</span>
          <span>${t("addProject")}</span>
        </button>`;
      actionBar.querySelector("#categoryAddBtn")?.addEventListener("click", () => {
        openAddProjectModal(activeCategory);
      });
      bindClickRipples(actionBar);
    }
  }

  const allItems = getAllPortfolioItems();
  const filtered =
    activeCategory === "All"
      ? allItems
      : allItems.filter((item) => item.category === activeCategory);

  if (!filtered.length) {
    const heading =
      activeCategory === "All"
        ? t("noProjectsAll")
        : `${t("noProjectsIn")} ${getCategoryLabel(activeCategory)}`;

    container.innerHTML = `
      <div class="portfolio-empty">
        <div class="empty-icon-wrap" aria-hidden="true">${ICONS.folder}</div>
        <h3 class="empty-title">${heading}</h3>
      </div>`;
    return;
  }

  container.innerHTML = `
    <div class="portfolio-grid">
      ${filtered
        .map((item) => {
          const src = getMediaSrc(item);
          const isVideo = item.mediaType === "video" || item.mediaType === "session-video";
          const mediaHtml = src
            ? isVideo
              ? `<video src="${src}" muted playsinline loop preload="metadata"></video>`
              : `<img src="${src}" alt="${item.title}" loading="lazy" />`
            : `<div class="portfolio-media-placeholder">${getCategoryLabel(item.category)}</div>`;

          return `
          <article class="portfolio-card">
            <div class="portfolio-media">
              ${mediaHtml}
              <span class="demo-pill">${getCategoryLabel(item.category)}</span>
              ${
                isAdmin && item.isUserProject
                  ? `<button type="button" class="project-delete-btn" data-delete-id="${item.id}" aria-label="Delete project">${ICONS.trash}</button>`
                  : ""
              }
            </div>
            <div class="portfolio-body">
              <div class="portfolio-meta">
                <span class="portfolio-client">${item.client || "Arivex Studio"}</span>
                <span>${item.year || new Date().getFullYear()}</span>
              </div>
              <h3 class="portfolio-title">${item.title}</h3>
              <p class="portfolio-desc">${item.description}</p>
              <div class="portfolio-footer">
                <div class="portfolio-card-actions">
                  <button type="button" class="btn btn-gold btn-sm ripple-btn" data-project-id="${item.id}">
                    <span>${t("viewDetails")}</span>
                  </button>
                  ${
                    item.liveUrl
                      ? `<a href="${item.liveUrl}" class="btn btn-outline btn-sm ripple-btn" target="_blank" rel="noopener noreferrer">
                          <span>${t("openLink")}</span>
                          <span class="btn-icon" aria-hidden="true">${ICONS["arrow-up-right"]}</span>
                        </a>`
                      : ""
                  }
                </div>
              </div>
            </div>
          </article>`;
        })
        .join("")}
    </div>`;

  container.querySelectorAll("[data-project-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = filtered.find((p) => p.id === btn.getAttribute("data-project-id"));
      if (item) openProjectModal(item);
    });
  });

  container.querySelectorAll("[data-delete-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!isAdmin) return;
      const id = btn.getAttribute("data-delete-id");
      const remaining = loadUserProjects().filter((p) => p.id !== id);
      if (sessionMediaCache[id]) {
        URL.revokeObjectURL(sessionMediaCache[id]);
        delete sessionMediaCache[id];
      }
      saveUserProjects(remaining);
      renderPortfolioContent();
    });
  });

  bindClickRipples(container);
}

/* ============================================================
   ADD PROJECT MODAL (Admin Only)
   ============================================================ */
let pendingUpload = null;

function openAddProjectModal(preselectedCategory) {
  if (!isAdmin) return;
  const modal = document.getElementById("addProjectModal");
  if (!modal) return;
  const catSelect = document.getElementById("projCategory");
  const chosen = preselectedCategory && preselectedCategory !== "All" ? preselectedCategory : activeCategory;
  if (catSelect && chosen !== "All") catSelect.value = chosen;
  document.getElementById("addProjectFeedback").textContent = "";
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeAddProjectModal() {
  const modal = document.getElementById("addProjectModal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function compressImageToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1000;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => resolve(reader.result);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function initAddProjectModal() {
  const closeBtn = document.getElementById("closeAddProjectBtn");
  const cancelBtn = document.getElementById("cancelAddProjectBtn");
  const backdrop = document.getElementById("addProjectBackdrop");
  const form = document.getElementById("addProjectForm");
  const fileInput = document.getElementById("projFile");
  const fileLabel = document.getElementById("fileDropLabel");
  const preview = document.getElementById("uploadPreview");
  const feedback = document.getElementById("addProjectFeedback");
  if (!form) return;

  const resetUpload = () => {
    pendingUpload = null;
    if (fileInput) fileInput.value = "";
    if (fileLabel) fileLabel.textContent = t("chooseFile");
    if (preview) {
      preview.hidden = true;
      preview.innerHTML = "";
    }
  };

  closeBtn?.addEventListener("click", closeAddProjectModal);
  cancelBtn?.addEventListener("click", closeAddProjectModal);
  backdrop?.addEventListener("click", closeAddProjectModal);

  fileInput?.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) { resetUpload(); return; }

    if (fileLabel) fileLabel.textContent = file.name;
    feedback.classList.remove("error");

    if (file.type.startsWith("image/")) {
      const dataUrl = await compressImageToDataUrl(file);
      pendingUpload = { type: "image", dataUrl };
      preview.hidden = false;
      preview.innerHTML = `<img src="${dataUrl}" alt="Preview" />`;
    } else if (file.type.startsWith("video/")) {
      const objUrl = URL.createObjectURL(file);
      preview.hidden = false;
      preview.innerHTML = `<video src="${objUrl}" controls muted playsinline></video>`;
      if (file.size <= 2 * 1024 * 1024) {
        const dataUrl = await readFileAsDataUrl(file);
        pendingUpload = { type: "video", dataUrl };
        feedback.textContent = "";
      } else {
        pendingUpload = { type: "session-video", objectUrl: objUrl };
        feedback.textContent = "Large video attached for this session. Use a video link for permanent playback.";
      }
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    const title = document.getElementById("projTitle").value.trim();
    const category = document.getElementById("projCategory").value;
    const description = document.getElementById("projDesc").value.trim();
    let liveUrl = document.getElementById("projUrl").value.trim();

    feedback.classList.remove("error");
    if (!title || !description) {
      feedback.classList.add("error");
      feedback.textContent = "Please enter both a Project Title and Description.";
      return;
    }

    if (liveUrl && !/^https?:\/\//i.test(liveUrl)) liveUrl = `https://${liveUrl}`;

    const id = `proj-${Date.now()}`;
    const newProject = {
      id,
      title,
      category,
      tag: category,
      client: "Arivex Studio",
      year: String(new Date().getFullYear()),
      description,
      overview: description,
      liveUrl,
      isUserProject: true,
      mediaType: pendingUpload ? pendingUpload.type : "none",
      mediaData: pendingUpload && pendingUpload.dataUrl ? pendingUpload.dataUrl : ""
    };

    if (pendingUpload?.type === "session-video" && pendingUpload.objectUrl) {
      sessionMediaCache[id] = pendingUpload.objectUrl;
    }

    const list = loadUserProjects();
    list.unshift(newProject);
    if (!saveUserProjects(list)) {
      feedback.classList.add("error");
      feedback.textContent = "Storage limit reached. Try a smaller image or live URL.";
      return;
    }

    if (activeCategory !== "All" && activeCategory !== category) setActiveCategory(category);
    else renderPortfolioContent();

    form.reset();
    resetUpload();
    closeAddProjectModal();
  });
}

/* ============================================================
   TEAM
   ============================================================ */
function renderTeam() {
  const grid = document.getElementById("teamGrid");
  if (!grid) return;

  grid.innerHTML = TEAM_MEMBERS.map((member, idx) => {
    const roleLabel = (I18N[currentLang] && I18N[currentLang].roles[member.role]) || member.role;
    const focusLabel = (I18N[currentLang] && I18N[currentLang].focuses[member.focus]) || member.focus;
    return `
    <article class="team-card" style="--d: ${60 + idx * 85}ms">
      <div class="team-card-inner">
        <div class="team-crest" aria-hidden="true">
          <span class="team-monogram">${member.monogram}</span>
          <span class="team-crest-icon">${ICONS[member.icon] || ICONS.sparkles}</span>
        </div>
        <h3 class="team-name">${member.name}</h3>
        <span class="team-role-pill">${roleLabel}</span>
        <div class="team-divider" aria-hidden="true"></div>
        <p class="team-focus">${focusLabel}</p>
      </div>
    </article>`;
  }).join("");
}

/* ============================================================
   CANVAS 1: HOME — WebGL 3D Golden & Platinum Liquid Light Waves
   (Interactive Mouse & Touch-Drag Bending + Champagne Refraction Glow)
   With silky Canvas 2D fallback if WebGL is unavailable.
   ============================================================ */
function initHomeLiquidShader() {
  const canvas = document.getElementById("homeLiquidCanvas");
  if (!canvas) return;

  let w = window.innerWidth;
  let h = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.75);

  // Smooth interactive pointer state (mouse + touch drag)
  let targetX = 0.52;
  let targetY = 0.5;
  let smoothX = 0.52;
  let smoothY = 0.5;
  let targetPresence = 0.0;
  let smoothPresence = 0.0;
  let velocity = 0.0;
  let lastRawX = 0.52;
  let lastRawY = 0.5;

  const updatePointer = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / (rect.width || 1);
    const ny = 1.0 - (clientY - rect.top) / (rect.height || 1);
    const moveDist = Math.hypot(nx - lastRawX, ny - lastRawY);
    lastRawX = nx;
    lastRawY = ny;
    targetX = Math.max(0, Math.min(1, nx));
    targetY = Math.max(0, Math.min(1, ny));
    targetPresence = 1.0;
    velocity = Math.min(1.6, velocity + moveDist * 14.0);
  };

  window.addEventListener("mousemove", (e) => {
    if (activeView !== "home") return;
    updatePointer(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener("touchmove", (e) => {
    if (activeView !== "home" || !e.touches.length) return;
    updatePointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  window.addEventListener("touchstart", (e) => {
    if (activeView !== "home" || !e.touches.length) return;
    updatePointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  document.addEventListener("mouseleave", () => {
    targetPresence = 0.0;
  });

  // Try WebGL first for true silky 3D liquid metallic shading
  const gl = canvas.getContext("webgl", { alpha: false, antialias: true, powerPreference: "high-performance" })
          || canvas.getContext("experimental-webgl", { alpha: false, antialias: true });

  if (gl) {
    const vertexSrc = `
      attribute vec2 a_pos;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fragmentSrc = `
      precision highp float;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_presence;
      uniform float u_energy;

      // Soft value noise for seamless silky warping
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float val = 0.0;
        float amp = 0.52;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          val += amp * noise(p);
          p = rot * p * 1.92 + vec2(1.7, 9.2);
          amp *= 0.48;
        }
        return val;
      }

      // Evaluates one translucent silky 3D liquid ribbon with specular ridge
      vec2 ribbon(vec2 p, float baseOffset, float freq, float speed, float width, float phase) {
        float t = u_time * speed;
        float warp = fbm(vec2(p.x * 0.72 + t * 0.16, p.y * 0.55 - t * 0.12 + phase));
        float wave =
          sin(p.x * freq + t + warp * 2.4 + phase) * 0.24 +
          cos(p.x * (freq * 0.55) - t * 0.72 + warp * 1.6) * 0.14;
        float dist = abs((p.y - baseOffset) - wave);

        // Soft volumetric body + ultra-crisp liquid specular crest
        float body = exp(-pow(dist / width, 1.65));
        float crest = exp(-pow(dist / (width * 0.22), 2.0));
        return vec2(body, crest);
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / u_res.xy;
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
        vec2 m = vec2((u_mouse.x - 0.5) * aspect, u_mouse.y - 0.5);

        // Cursor-reactive bending & liquid ripple distortion
        vec2 delta = p - m;
        float mDist = length(delta);
        float influence = exp(-mDist * mDist * 5.2) * u_presence;
        float ripple = sin(mDist * 18.0 - u_time * 4.4) * exp(-mDist * 3.8) * (0.018 + u_energy * 0.036) * u_presence;
        vec2 bendDir = normalize(delta + vec2(0.0001));
        vec2 distorted = p - bendDir * (influence * 0.11) + bendDir * ripple;

        // Slight diagonal luxury composition angle
        float ang = -0.34;
        float ca = cos(ang);
        float sa = sin(ang);
        vec2 q = mat2(ca, -sa, sa, ca) * distorted;

        // Deep obsidian studio backdrop
        vec3 col = vec3(0.012, 0.012, 0.016);

        // Soft ambient champagne & platinum depth pool
        col += vec3(0.045, 0.036, 0.018) * exp(-length(p * vec2(0.85, 1.15)) * 1.45);
        col += vec3(0.022, 0.025, 0.034) * exp(-length(p - vec2(-0.35, 0.25)) * 1.6);

        // Luxury Gold & Liquid Platinum palette
        vec3 goldRich = vec3(0.84, 0.66, 0.22);
        vec3 goldChampagne = vec3(1.0, 0.90, 0.62);
        vec3 goldDeep = vec3(0.54, 0.36, 0.09);
        vec3 platMid = vec3(0.68, 0.72, 0.80);
        vec3 platBright = vec3(0.95, 0.96, 1.0);

        // Flowing translucent 3D liquid waves
        vec2 r1 = ribbon(q, -0.22, 2.15, 0.38, 0.19, 0.2);
        vec2 r2 = ribbon(q,  0.04, 1.85, -0.31, 0.15, 1.8);
        vec2 r3 = ribbon(q,  0.24, 2.45, 0.27, 0.18, 3.6);
        vec2 r4 = ribbon(q, -0.06, 2.85, 0.44, 0.11, 5.1);
        vec2 r5 = ribbon(q,  0.14, 1.60, -0.24, 0.22, 7.0);

        // Layer Golden silk waves
        col += mix(goldDeep, goldRich, r1.x) * r1.x * 0.52;
        col += goldChampagne * r1.y * 0.72;

        // Layer Liquid Platinum counter wave
        col += platMid * r2.x * 0.36;
        col += platBright * r2.y * 0.58;

        // Layer Champagne Gold upper sweep
        col += mix(goldRich, goldChampagne, r3.x) * r3.x * 0.42;
        col += goldChampagne * r3.y * 0.62;

        // Crisp slender silk glint filament
        col += mix(platBright, goldChampagne, 0.55) * r4.x * 0.28;
        col += vec3(1.0, 0.96, 0.85) * r4.y * 0.68;

        // Broad atmospheric platinum sheen wave
        col += platMid * r5.x * 0.19;
        col += goldRich * r5.y * 0.34;

        // Soft Champagne Gold refraction glow illuminating around the cursor
        float refHalo = exp(-mDist * mDist * 8.5) * u_presence;
        float refCore = exp(-mDist * mDist * 28.0) * u_presence;
        col += goldRich * refHalo * (0.34 + u_energy * 0.22);
        col += goldChampagne * refCore * 0.28;

        // Subtle cinematic vignette & ACES-style soft tone curve so highlights gleam silky
        col *= 1.0 - smoothstep(0.45, 1.25, length(p * vec2(0.75, 1.05))) * 0.58;
        col = col / (col + vec3(0.88));
        col = pow(max(col, vec3(0.0)), vec3(0.95));

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vertexSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragmentSrc);

    if (vs && fs) {
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);

      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.useProgram(prog);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );
        const posLoc = gl.getAttribLocation(prog, "a_pos");
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        const uRes = gl.getUniformLocation(prog, "u_res");
        const uTime = gl.getUniformLocation(prog, "u_time");
        const uMouse = gl.getUniformLocation(prog, "u_mouse");
        const uPresence = gl.getUniformLocation(prog, "u_presence");
        const uEnergy = gl.getUniformLocation(prog, "u_energy");

        const resize = () => {
          dpr = Math.min(window.devicePixelRatio || 1, 1.75);
          w = window.innerWidth;
          h = window.innerHeight;
          canvas.width = Math.max(1, Math.floor(w * dpr));
          canvas.height = Math.max(1, Math.floor(h * dpr));
          gl.viewport(0, 0, canvas.width, canvas.height);
        };
        resize();
        window.addEventListener("resize", resize);

        const start = performance.now();
        const render = (now) => {
          if (activeView === "home") {
            smoothX += (targetX - smoothX) * 0.08;
            smoothY += (targetY - smoothY) * 0.08;
            smoothPresence += (targetPresence - smoothPresence) * 0.06;
            velocity *= 0.92;

            gl.uniform2f(uRes, canvas.width, canvas.height);
            gl.uniform1f(uTime, (now - start) * 0.001);
            gl.uniform2f(uMouse, smoothX, smoothY);
            gl.uniform1f(uPresence, smoothPresence);
            gl.uniform1f(uEnergy, velocity);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
          }
          requestAnimationFrame(render);
        };
        requestAnimationFrame(render);
        return;
      }
    }
  }

  // Graceful Canvas 2D fallback (zero dots or spider-web lines)
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let t = 0;

  const resize2d = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize2d();
  window.addEventListener("resize", resize2d);

  const ribbons2d = [
    { y: 0.36, amp: 65, freq: 1.8, speed: 0.75, width: 120, color: ["rgba(212,175,55,0)", "rgba(248,218,124,0.42)", "rgba(212,175,55,0)"] },
    { y: 0.52, amp: 78, freq: 1.5, speed: -0.62, width: 140, color: ["rgba(220,226,238,0)", "rgba(235,240,248,0.28)", "rgba(220,226,238,0)"] },
    { y: 0.66, amp: 58, freq: 2.1, speed: 0.52, width: 100, color: ["rgba(180,126,28,0)", "rgba(255,232,164,0.34)", "rgba(180,126,28,0)"] }
  ];

  const render2d = () => {
    if (activeView === "home") {
      t += 0.012;
      smoothX += (targetX - smoothX) * 0.08;
      smoothY += (targetY - smoothY) * 0.08;
      smoothPresence += (targetPresence - smoothPresence) * 0.06;

      ctx.fillStyle = "#040406";
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.filter = "blur(32px)";
      for (const rb of ribbons2d) {
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, rb.color[0]);
        grad.addColorStop(0.5, rb.color[1]);
        grad.addColorStop(1, rb.color[2]);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 28) {
          const u = x / (w || 1);
          const md = Math.abs(u - smoothX);
          const pull = Math.exp(-md * md * 12) * ((0.5 - smoothY) * 90) * smoothPresence;
          const y = h * rb.y + Math.sin(u * Math.PI * rb.freq + t * rb.speed) * rb.amp + pull;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = rb.width;
        ctx.stroke();
      }
      ctx.restore();

      if (smoothPresence > 0.02) {
        const gx = smoothX * w;
        const gy = (1 - smoothY) * h;
        const halo = ctx.createRadialGradient(gx, gy, 8, gx, gy, 280);
        halo.addColorStop(0, `rgba(255,232,158,${0.2 * smoothPresence})`);
        halo.addColorStop(1, "transparent");
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, w, h);
      }
    }
    requestAnimationFrame(render2d);
  };
  requestAnimationFrame(render2d);
}

/* ============================================================
   CANVAS 2: PORTFOLIO — Floating Golden Stardust
   ============================================================ */
function initPortfolioCanvas() {
  const canvas = document.getElementById("portfolioCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1, t = 0;
  const motes = [];

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    w = rect.width || window.innerWidth;
    h = rect.height || window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  for (let i = 0; i < 36; i++) {
    motes.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.9 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -0.12 - Math.random() * 0.24,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.45
    });
  }

  const render = () => {
    if (activeView === "portfolio") {
      t += 0.015;
      ctx.clearRect(0, 0, w, h);

      const pool = ctx.createRadialGradient(w * 0.5, h * 0.48, 20, w * 0.5, h * 0.48, Math.max(w, h) * 0.48);
      pool.addColorStop(0, "rgba(212, 175, 55, 0.11)");
      pool.addColorStop(0.55, "rgba(212, 175, 55, 0.03)");
      pool.addColorStop(1, "transparent");
      ctx.fillStyle = pool;
      ctx.fillRect(0, 0, w, h);

      for (const m of motes) {
        m.x += m.vx + Math.sin(t + m.phase) * 0.08;
        m.y += m.vy;
        if (m.y < -20) { m.y = h + 20; m.x = Math.random() * w; }
        if (m.x < -20) m.x = w + 20;
        if (m.x > w + 20) m.x = -20;

        const a = m.alpha * (0.65 + 0.35 * Math.sin(t * 2 + m.phase));
        const glow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 5);
        glow.addColorStop(0, `rgba(255, 240, 194, ${a})`);
        glow.addColorStop(0.4, `rgba(212, 175, 55, ${a * 0.42})`);
        glow.addColorStop(1, "transparent");
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 5, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 248, 224, ${Math.min(0.95, a * 1.4)})`;
        ctx.fill();
      }
    }
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
}

/* ============================================================
   CANVAS 3: CONTACT — Rotating Gold & Electric-Blue Geometric Rings
   ============================================================ */
function initContactCanvas() {
  const canvas = document.getElementById("contactCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1, t = 0;
  const specks = [];

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    w = rect.width || window.innerWidth;
    h = rect.height || window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  for (let i = 0; i < 36; i++) {
    specks.push({
      x: Math.random() * 500,
      y: Math.random() * 900,
      r: 0.9 + Math.random() * 2,
      vy: 0.2 + Math.random() * 0.4,
      color: i % 2 === 0 ? "rgba(255, 232, 152," : "rgba(56, 189, 248,"
    });
  }

  const drawRing = (radius, angle, dash, color, width, glow) => {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.shadowBlur = glow;
    ctx.shadowColor = color;
    ctx.stroke();
    ctx.restore();
  };

  const render = () => {
    if (activeView === "contact") {
      t += 0.008;
      ctx.clearRect(0, 0, w, h);

      const minDim = Math.min(w, h);
      drawRing(minDim * 0.42, t, [24, 18], "rgba(245, 208, 92, 0.36)", 1.5, 16);
      drawRing(minDim * 0.54, -t * 0.85, [50, 22, 8, 22], "rgba(56, 189, 248, 0.32)", 1.4, 18);
      drawRing(minDim * 0.66, t * 0.5, [10, 20], "rgba(212, 175, 55, 0.22)", 1.2, 12);

      for (const s of specks) {
        s.y -= s.vy;
        if (s.y < -10) { s.y = h + 10; s.x = Math.random() * w; }
        const alpha = 0.25 + 0.3 * Math.sin(t * 4 + s.x);
        ctx.beginPath();
        ctx.arc(s.x % w, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `${s.color}${alpha.toFixed(2)})`;
        ctx.fill();
      }
    }
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
}

/* ============================================================
   PROJECT PREVIEW MODAL
   ============================================================ */
function openProjectModal(item) {
  const modal = document.getElementById("demoModal");
  if (!modal) return;
  const src = getMediaSrc(item);
  const isVideo = item.mediaType === "video" || item.mediaType === "session-video";
  const visualEl = document.getElementById("modalVisual");
  if (src) {
    visualEl.hidden = false;
    visualEl.innerHTML = isVideo
      ? `<video src="${src}" controls playsinline></video>`
      : `<img src="${src}" alt="${item.title}" />`;
  } else {
    visualEl.hidden = true;
    visualEl.innerHTML = "";
  }
  document.getElementById("modalTag").textContent = getCategoryLabel(item.category);
  document.getElementById("modalYear").textContent = item.year || "";
  document.getElementById("modalTitle").textContent = item.title;
  document.getElementById("modalClient").textContent = item.client || "Arivex Studio";
  document.getElementById("modalOverview").textContent = item.overview || item.description;

  const hasDetails = (item.deliverables && item.deliverables.length) || (item.tools && item.tools.length);
  const gridEl = modal.querySelector(".modal-details-grid");
  if (gridEl) gridEl.hidden = !hasDetails;
  document.getElementById("modalDeliverables").innerHTML = (item.deliverables || []).map((d) => `<li>${d}</li>`).join("");
  document.getElementById("modalTools").innerHTML = (item.tools || []).map((tItem) => `<span class="modal-tool-pill">${tItem}</span>`).join("");

  const liveBtn = document.getElementById("modalLiveBtn");
  if (item.liveUrl) {
    liveBtn.hidden = false;
    liveBtn.setAttribute("href", item.liveUrl);
  } else {
    liveBtn.hidden = true;
  }

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeProjectModal() {
  const modal = document.getElementById("demoModal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function initModalEvents() {
  document.getElementById("modalClose")?.addEventListener("click", closeProjectModal);
  document.getElementById("modalBackdrop")?.addEventListener("click", closeProjectModal);
  document.getElementById("modalInquireBtn")?.addEventListener("click", () => {
    closeProjectModal();
    switchView("contact");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeProjectModal();
      closeAddProjectModal();
    }
  });
}

/* ============================================================
   INQUIRY FORM — Zero-Backend FormSubmit AJAX Email Notification
   ============================================================ */
function initContactForm() {
  const form = document.getElementById("contactForm");
  const feedback = document.getElementById("formFeedback");
  const submitBtn = document.getElementById("inquirySubmitBtn");
  if (!form) return;

  const getFields = () => ({
    name: document.getElementById("clientName").value.trim(),
    email: document.getElementById("clientEmail").value.trim(),
    service: document.getElementById("serviceSelect").value,
    details: document.getElementById("projectDetails").value.trim()
  });

  const validate = ({ name, email, service, details }) => {
    let valid = true;
    const setErr = (id, msg) => {
      const el = document.getElementById(id);
      if (el) el.textContent = msg;
      if (msg) valid = false;
    };
    setErr("nameError", name.length < 2 ? "Enter your name." : "");
    setErr("emailError", !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Enter a valid email." : "");
    setErr("serviceError", !service ? "Select a service." : "");
    setErr("detailsError", details.length < 8 ? "Add a short brief." : "");
    return valid;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = getFields();
    feedback.classList.remove("error");

    if (!validate(data)) {
      feedback.classList.add("error");
      feedback.textContent = "Please complete the highlighted fields.";
      return;
    }

    // Always store inquiry locally in Admin Client Inquiries inbox
    addInquiryToInbox(data);

    const notifyEmail = (loadContactInfo().notifyEmail || AGENCY_CONFIG.notifyEmail || "").trim();
    const endpoint = `https://formsubmit.co/ajax/${encodeURIComponent(notifyEmail)}`;

    const btnTextSpan = submitBtn?.querySelector("span[data-i18n]");
    if (submitBtn) submitBtn.disabled = true;
    if (btnTextSpan) btnTextSpan.textContent = t("sendingInquiry");
    feedback.textContent = "";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          service: data.service,
          message: data.details,
          _subject: `New Arivex Studio Inquiry — ${data.service}`,
          _captcha: "false",
          _template: "table"
        })
      });

      if (!response.ok) throw new Error("FormSubmit request failed");
      feedback.textContent = t("inquirySuccess");
      showInquiryToast(t("inquirySuccess"), false);
      form.reset();
    } catch {
      feedback.classList.add("error");
      feedback.textContent = t("inquiryError");
      showInquiryToast(t("inquiryError"), true);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (btnTextSpan) btnTextSpan.textContent = t("sendInquiry");
    }
  });
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  initAntiCopyProtection();
  hydrateIcons();
  applyContactLinks();
  renderServices();
  renderFilterTabs();
  renderPortfolioContent();
  renderTeam();
  initViewSwitcher();
  initModalEvents();
  initAddProjectModal();
  initContactEditor();
  initContactForm();
  initSettingsMenu();
  initThemeSwitcher();
  initPasswordEyeToggles();
  initWebsiteQrCode();
  initAdminAccess();
  initHomeLiquidShader();
  initPortfolioCanvas();
  initContactCanvas();
  bindClickRipples(document);
  registerServiceWorker();
});

/* ============================================================
   PWA SERVICE WORKER REGISTRATION (Skips file:// to avoid errors)
   ============================================================ */
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (window.location.protocol !== "https:" && window.location.protocol !== "http:") return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {
      /* gracefully ignore registration issues in restricted environments */
    });
  });
}
