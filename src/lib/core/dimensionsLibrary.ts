import type { DomainKey, ReworkRisk } from "./schema";

export interface DomainMeta {
  key: DomainKey;
  label: string;
  shortLabel: string;
  description: string;
  keywords: string[];
  defaultOutOfScope: { text: string; reason: string }[];
}

export interface MasterDimension {
  id: string;
  domain: DomainKey;
  label: string;
  description: string;
  isBlocker: boolean;
  reworkRisk: ReworkRisk;
  defaultQuestion: string;
  suggestedOptions: string[];
  /** Lightweight deterministic patterns for local fallback extraction. */
  confirmedPatterns: RegExp[];
  unclearKeywords?: string[];
}

export const DOMAINS: Record<DomainKey, DomainMeta> = {
  web_development: {
    key: "web_development",
    label: "Web Development",
    shortLabel: "Web",
    description: "Marketing sites, studio portfolios, landing pages, CMS builds, and web apps.",
    keywords: [
      "website",
      "web",
      "site",
      "landing page",
      "homepage",
      "portfolio",
      "sitemap",
      "nextjs",
      "react",
      "webflow",
      "wordpress",
      "shopify",
      "cms",
      "domain",
      "hosting",
      "seo",
      "studio site",
    ],
    defaultOutOfScope: [
      {
        text: "Copywriting & content creation",
        reason: "No confirmed owner for drafting page copy.",
      },
      {
        text: "On-page SEO, analytics & schema markup",
        reason: "Not explicitly requested in client message.",
      },
      {
        text: "Paid stock photos, fonts & third-party licenses",
        reason: "Licensing fees are separate unless confirmed.",
      },
      {
        text: "Hosting fees, domain purchase & DNS migration",
        reason: "Recurring infrastructure costs sit outside build fee.",
      },
      {
        text: "Extra revision rounds beyond agreed cap",
        reason: "Protects schedule from open-ended polish loops.",
      },
      {
        text: "Ongoing post-launch maintenance & bug-fix retainer",
        reason: "Support duration is not confirmed.",
      },
    ],
  },
  brand_ui_ux: {
    key: "brand_ui_ux",
    label: "Brand & UI/UX Design",
    shortLabel: "Design",
    description: "Logo systems, visual identities, pitch decks, and Figma UI/UX design.",
    keywords: [
      "logo",
      "brand",
      "branding",
      "rebrand",
      "identity",
      "figma",
      "ui",
      "ux",
      "design system",
      "mockup",
      "wireframe",
      "typography",
      "color palette",
      "packaging",
      "style guide",
    ],
    defaultOutOfScope: [
      {
        text: "Frontend/code implementation",
        reason: "Design scope does not include engineering handoff build.",
      },
      {
        text: "Commercial font & stock licensing fees",
        reason: "Font seats and imagery licenses are billed separately.",
      },
      {
        text: "Print production coordination & physical proofs",
        reason: "Only digital design deliverables are scoped.",
      },
      {
        text: "Brand naming & trademark legal clearance",
        reason: "Legal verification is excluded from design work.",
      },
      {
        text: "Additional concept directions beyond agreed rounds",
        reason: "Prevents unbounded exploration cycles.",
      },
    ],
  },
  video_motion: {
    key: "video_motion",
    label: "Video Editing & Motion",
    shortLabel: "Video",
    description: "Short-form reels, launch videos, YouTube edits, and motion graphics.",
    keywords: [
      "video",
      "edit",
      "editing",
      "reel",
      "reels",
      "tiktok",
      "youtube",
      "shorts",
      "footage",
      "caption",
      "subtitle",
      "motion",
      "animation",
      "thumbnail",
      "color grade",
      "voiceover",
      "cutdown",
    ],
    defaultOutOfScope: [
      {
        text: "On-location filming or new raw footage shoots",
        reason: "Assumes client supplies usable raw assets.",
      },
      {
        text: "Paid music track or SFX commercial licensing",
        reason: "Licensing costs depend on platform & ad usage.",
      },
      {
        text: "Multi-language subtitle translation & localization",
        reason: "Only source language captions are assumed if requested.",
      },
      {
        text: "Custom 3D modeling or frame-by-frame illustration",
        reason: "High-effort motion assets require separate quote.",
      },
      {
        text: "Project source file delivery (Premiere/After Effects)",
        reason: "Raw working files are separate unless confirmed.",
      },
    ],
  },
  mobile_saas: {
    key: "mobile_saas",
    label: "Mobile App & SaaS",
    shortLabel: "Mobile",
    description: "iOS/Android apps, cross-platform MVPs, dashboards, and SaaS products.",
    keywords: [
      "app",
      "mobile",
      "ios",
      "android",
      "flutter",
      "react native",
      "saas",
      "dashboard",
      "mvp",
      "login",
      "auth",
      "subscription",
      "stripe",
      "api",
      "app store",
      "play store",
    ],
    defaultOutOfScope: [
      {
        text: "Apple Developer & Google Play store fees",
        reason: "Client owns store accounts and annual fees.",
      },
      {
        text: "Third-party API, cloud hosting & SMS/email usage bills",
        reason: "Ongoing SaaS/cloud infrastructure is client-funded.",
      },
      {
        text: "Admin back-office dashboard not listed in core screens",
        reason: "Unstated internal tools multiply engineering scope.",
      },
      {
        text: "Compliance audits (SOC 2, HIPAA, GDPR legal review)",
        reason: "Formal certification requires specialized counsel.",
      },
      {
        text: "Post-launch SLA, feature roadmap & OS updates",
        reason: "Long-term support requires a separate retainer.",
      },
    ],
  },
  copywriting_automation: {
    key: "copywriting_automation",
    label: "Copywriting & Automation",
    shortLabel: "Copy/Auto",
    description: "Email sequences, landing page copy, n8n/Zapier automations, and ops workflows.",
    keywords: [
      "copy",
      "copywriting",
      "blog",
      "newsletter",
      "email sequence",
      "zapier",
      "make.com",
      "n8n",
      "automation",
      "workflow",
      "webhook",
      "crm",
      "hubspot",
      "airtable",
      "script",
      "article",
    ],
    defaultOutOfScope: [
      {
        text: "Paid SaaS automation plan upgrades & API quotas",
        reason: "Tool subscription tiers remain client-paid.",
      },
      {
        text: "CRM data cleanup & legacy record migration",
        reason: "Dirty source data dramatically increases hours.",
      },
      {
        text: "Visual design & HTML email template coding",
        reason: "Copy/automation excludes custom design unless added.",
      },
      {
        text: "A/B testing management & ongoing campaign optimization",
        reason: "Continuous optimization is outside one-off delivery.",
      },
    ],
  },
};

/**
 * 39 Master Scoping Dimensions across 5 distinct domains.
 * Active domain dimensions are selected dynamically; all others are pruned with explicit reasons.
 */
export const MASTER_DIMENSIONS: MasterDimension[] = [
  // --- WEB DEVELOPMENT (10 dimensions) ---
  {
    id: "web_project_purpose",
    domain: "web_development",
    label: "Project Purpose / Audience",
    description: "What the site is for and who it serves (e.g., studio showcase, lead gen, e-commerce).",
    isBlocker: true,
    reworkRisk: "Medium",
    defaultQuestion: "What is the primary goal and target audience for this website?",
    suggestedOptions: ["A) Studio portfolio / credibility", "B) Lead generation / bookings", "C) Selling products / services online"],
    confirmedPatterns: [
      /\bfor (?:our|a|an|my)\s+(?:[\w\s]{0,25})?(?:studio|agency|business|startup|company|brand|shop|clinic|cafe)\b/i,
      /\btarget audience\b.{0,40}/i,
    ],
  },
  {
    id: "web_pages_sitemap",
    domain: "web_development",
    label: "Pages / Sitemap",
    description: "Exact list and count of pages (Home, About, Work, Contact, Blog, etc.).",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "Which exact pages do you need in the initial launch?",
    suggestedOptions: ["A) 1-page landing site", "B) 4–5 pages (Home, About, Work, Services, Contact)", "C) 6+ pages incl. Blog/Case Studies"],
    confirmedPatterns: [
      /\b(\d+\s*pages?|single[\s-]page|one[\s-]page|home,\s*about|landing page)\b/i,
      /\b(home|about|work|portfolio|services|contact|pricing|blog)\b.*\b(home|about|work|portfolio|services|contact|pricing|blog)\b/i,
    ],
  },
  {
    id: "web_core_features",
    domain: "web_development",
    label: "Core Features & Integrations",
    description: "Interactive functionality (contact form, booking calendar, payments, animations, search).",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "Which interactive features are must-haves for launch?",
    suggestedOptions: ["A) Contact form only", "B) Contact form + booking calendar", "C) E-commerce / payments / accounts"],
    confirmedPatterns: [
      /\b(contact form|booking|calendly|stripe|checkout|payment|newsletter|search|filter|calculator|login)\b/i,
    ],
  },
  {
    id: "web_visual_style",
    domain: "web_development",
    label: "Visual Style / Reference",
    description: "Concrete design references, existing brand guide, or mood board.",
    isBlocker: false,
    reworkRisk: "Medium",
    defaultQuestion: "Do you have 1–2 reference websites or existing brand guidelines to match?",
    suggestedOptions: ["A) We have a brand guide / Figma", "B) Will share 2–3 reference links", "C) Open to your proposed direction"],
    confirmedPatterns: [
      /\b(figma|brand guide|style guide|reference|like\s+[\w.-]+\.(com|io|co)|minimalist editorial|dark mode)\b/i,
    ],
    unclearKeywords: ["modern", "clean", "nice", "sleek", "professional", "minimal"],
  },
  {
    id: "web_copy_assets_owner",
    domain: "web_development",
    label: "Copy & Brand Assets Owner",
    description: "Who provides final written copy, logo, photos, and case studies.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "Who is supplying the written copy, photos, and logo?",
    suggestedOptions: ["A) We provide final copy & assets", "B) You draft copy, we provide photos", "C) Full copy + asset sourcing needed"],
    confirmedPatterns: [
      /\b(we('ll| will)\s+(provide|send|supply|share)\s+(?:all\s+|the\s+|our\s+|final\s+){0,3}(copy|text|content|photos|logo|assets)|client provides|copy is ready|assets are ready)\b/i,
    ],
  },
  {
    id: "web_cms_admin",
    domain: "web_development",
    label: "CMS / Admin Editing",
    description: "Whether non-technical teammates need to edit text, blog posts, or portfolio items.",
    isBlocker: false,
    reworkRisk: "Medium",
    defaultQuestion: "Does your team need a CMS to edit content after launch?",
    suggestedOptions: ["A) Static site (developer updates)", "B) Simple CMS for blog/portfolio", "C) Full page-builder CMS"],
    confirmedPatterns: [
      /\b(no cms|static site|sanity|contentful|strapi|webflow cms|wordpress|editable cms|don't need a cms)\b/i,
    ],
  },
  {
    id: "web_hosting_domain",
    domain: "web_development",
    label: "Hosting & Domain",
    description: "Where the site deploys and who owns the domain / DNS credentials.",
    isBlocker: true,
    reworkRisk: "Medium",
    defaultQuestion: "Do you already have a domain and preferred hosting platform?",
    suggestedOptions: ["A) Domain owned + deploy to Vercel/Netlify", "B) Existing host (Webflow/WP/cPanel)", "C) Need help purchasing & setting up"],
    confirmedPatterns: [
      /\b(vercel|netlify|cloudflare|aws|godaddy|namecheap|domain (owned|ready)|already have (a )?domain|host(ing)? on)\b/i,
    ],
  },
  {
    id: "web_deadline",
    domain: "web_development",
    label: "Launch Deadline",
    description: "Hard calendar date or target launch week.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "What is your target launch date (calendar date or week)?",
    suggestedOptions: ["A) Within 2 weeks", "B) 3–4 weeks", "C) 6+ weeks / flexible date"],
    confirmedPatterns: [
      /\b(by\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|\d{1,2}\/\d{1,2}(\/\d{2,4})?|in\s+\d+\s+(days?|weeks?|months?)|end of\s+(the\s+)?(month|quarter|week)|launch(?:ing)?\s+(on|by)\s+\w+)\b/i,
    ],
    unclearKeywords: ["asap", "quickly", "fast", "soon", "urgent", "rush"],
  },
  {
    id: "web_budget",
    domain: "web_development",
    label: "Budget Range",
    description: "Approved budget envelope or currency range.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "What budget range have you set aside for this build?",
    suggestedOptions: ["A) $1,500–$3,000", "B) $3,000–$6,000", "C) $6,000+"],
    confirmedPatterns: [
      /(?:\$|USD|EUR|GBP|₹|INR)\s*[\d,]+(?:\s*[-–to]+\s*(?:\$|USD|EUR|GBP|₹|INR)?\s*[\d,]+)?\s*k?\b/i,
      /\bbudget(?:\s+is|\s+of|:)?\s*(?:\$|USD|EUR|GBP|₹)?\s*\d[\d,]*(?:k)?\b/i,
    ],
  },
  {
    id: "web_definition_of_done",
    domain: "web_development",
    label: "Definition of Done & Revisions",
    description: "Acceptance criteria, included revision rounds, and handoff checklist.",
    isBlocker: true,
    reworkRisk: "Medium",
    defaultQuestion: "How many revision rounds and what sign-off criteria define launch-ready?",
    suggestedOptions: ["A) 2 revision rounds + live staging sign-off", "B) 1 round + mobile QA", "C) Custom acceptance checklist"],
    confirmedPatterns: [
      /\b(\d+\s+revision(s|\s+rounds?)|definition of done|sign[\s-]off|accept(?:ance)?\s+criteria|staging approval|mobile[\s-]qa)\b/i,
    ],
  },

  // --- BRAND & UI/UX DESIGN (8 dimensions) ---
  {
    id: "design_guidelines",
    domain: "brand_ui_ux",
    label: "Existing Brand Guidelines",
    description: "Current logos, colors, fonts, or starting from scratch.",
    isBlocker: true,
    reworkRisk: "Medium",
    defaultQuestion: "Do you have existing brand guidelines or is this from scratch?",
    suggestedOptions: ["A) Existing guide to evolve", "B) Logo only, need full palette/type", "C) Starting 100% from scratch"],
    confirmedPatterns: [/\b(existing (brand|logo|guide)|from scratch|no brand guide|style guide attached)\b/i],
  },
  {
    id: "design_deliverables_formats",
    domain: "brand_ui_ux",
    label: "Deliverables & File Formats",
    description: "Exact outputs required (Figma, SVG, PNG, PDF brand book, source files).",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "Which deliverables and export formats do you need?",
    suggestedOptions: ["A) Logo pack (SVG/PNG/PDF)", "B) Full Figma UI + design system", "C) Logo + mini brand book + social kit"],
    confirmedPatterns: [/\b(figma|svg|png|eps|pdf|brand book|vector|source files|social kit)\b/i],
  },
  {
    id: "design_target_audience",
    domain: "brand_ui_ux",
    label: "Target Audience",
    description: "Who the design needs to resonate with.",
    isBlocker: true,
    reworkRisk: "Medium",
    defaultQuestion: "Who is the primary audience or buyer persona?",
    suggestedOptions: ["A) B2B SaaS / enterprise buyers", "B) Gen-Z / D2C consumers", "C) Local community / boutique clients"],
    confirmedPatterns: [/\b(target(?:ing)?\s+(?:audience|users|customers)|b2b|b2c|d2c|enterprise|gen[\s-]z|founders|parents|developers)\b/i],
  },
  {
    id: "design_visual_reference",
    domain: "brand_ui_ux",
    label: "Visual Reference / Mood",
    description: "Tangible visual benchmarks, competitors, or mood boards.",
    isBlocker: false,
    reworkRisk: "Medium",
    defaultQuestion: "Can you share 2–3 brands or visuals you admire (and 1 you dislike)?",
    suggestedOptions: ["A) Will share mood board link", "B) Reference 2 competitors", "C) Propose 2 directions first"],
    confirmedPatterns: [/\b(mood\s*board|pinterest|dribbble|reference|inspired by|competitor)\b/i],
    unclearKeywords: ["modern", "clean", "sleek", "premium", "bold", "nice", "fresh"],
  },
  {
    id: "design_revision_rounds",
    domain: "brand_ui_ux",
    label: "Revision Rounds",
    description: "Agreed number of concepts and revision cycles.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "How many concepts and revision rounds should be included?",
    suggestedOptions: ["A) 2 concepts + 2 revision rounds", "B) 3 concepts + 2 rounds", "C) Hourly iterative sprints"],
    confirmedPatterns: [/\b(\d+\s+concepts?|\d+\s+revision(s|\s+rounds?)|two rounds)\b/i],
  },
  {
    id: "design_usage_rights",
    domain: "brand_ui_ux",
    label: "Usage Rights & Ownership",
    description: "Commercial transfer, print/digital rights, or exclusivity.",
    isBlocker: false,
    reworkRisk: "Low",
    defaultQuestion: "Do you need full commercial buyout and editable master files?",
    suggestedOptions: ["A) Full buyout on final payment", "B) Digital-only license", "C) Include print/merchandise rights"],
    confirmedPatterns: [/\b(full ownership|ip transfer|commercial rights|buyout|print rights)\b/i],
  },
  {
    id: "design_deadline",
    domain: "brand_ui_ux",
    label: "Delivery Deadline",
    description: "Final delivery or milestone presentation date.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "When do you need first concepts and final files delivered?",
    suggestedOptions: ["A) Concepts in 1 week, finals in 2", "B) 3–4 weeks total", "C) Fixed launch event date"],
    confirmedPatterns: [/\b(by\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|\d+\s+(days?|weeks?)|next (monday|friday|week|month))\b/i],
    unclearKeywords: ["asap", "quickly", "soon", "fast", "urgent"],
  },
  {
    id: "design_budget",
    domain: "brand_ui_ux",
    label: "Budget Range",
    description: "Approved project budget envelope.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "What budget range is approved for this design scope?",
    suggestedOptions: ["A) $1,000–$2,500", "B) $2,500–$5,000", "C) $5,000+"],
    confirmedPatterns: [/(?:\$|USD|EUR|GBP|₹|INR)\s*[\d,]+\s*k?\b/i],
  },

  // --- VIDEO EDITING / MOTION (7 dimensions) ---
  {
    id: "video_length",
    domain: "video_motion",
    label: "Video Length & Count",
    description: "Number of videos and target runtime per deliverable.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "How many videos and what target runtime for each?",
    suggestedOptions: ["A) 1 hero video (60–90s)", "B) 4 short reels (30–60s each)", "C) 10+ minute YouTube edit"],
    confirmedPatterns: [/\b(\d+\s*(?:sec|second|s|min|minute|m)\b|\d+\s*(?:videos?|reels?|shorts?|cutdowns?))/i],
  },
  {
    id: "video_aspect_ratio",
    domain: "video_motion",
    label: "Aspect Ratio & Platforms",
    description: "16:9 landscape, 9:16 vertical, 1:1 square, or multi-cut delivery.",
    isBlocker: true,
    reworkRisk: "Medium",
    defaultQuestion: "Which aspect ratio(s) and platforms are these for?",
    suggestedOptions: ["A) 9:16 vertical (Reels/TikTok/Shorts)", "B) 16:9 landscape (YouTube/Web)", "C) Both 16:9 + 9:16 cutdowns"],
    confirmedPatterns: [/\b(16:9|9:16|1:1|4:5|vertical|horizontal|landscape|square|tiktok|instagram reels|youtube)\b/i],
  },
  {
    id: "video_raw_footage",
    domain: "video_motion",
    label: "Raw Footage Source",
    description: "Duration, resolution, and delivery link for source clips.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "How much raw footage do you have and when can you upload it?",
    suggestedOptions: ["A) <30 mins ready in Drive/Frame.io", "B) 1–2 hrs raw footage", "C) Stock-only (no footage shot)"],
    confirmedPatterns: [/\b(raw footage|drive link|frame\.io|dropbox|4k|1080p|clips ready|minutes of footage)\b/i],
  },
  {
    id: "video_subtitles",
    domain: "video_motion",
    label: "Subtitles / Captions Style",
    description: "Burned-in dynamic captions, clean SRT, or no captions.",
    isBlocker: false,
    reworkRisk: "Low",
    defaultQuestion: "Do you need burned-in dynamic captions, SRT files, or none?",
    suggestedOptions: ["A) Dynamic burned-in captions", "B) Clean minimal subtitles / SRT", "C) No captions needed"],
    confirmedPatterns: [/\b(srt|burned[\s-]in|captions?|subtitles?|no captions)\b/i],
  },
  {
    id: "video_music_licensing",
    domain: "video_motion",
    label: "Music & SFX Licensing",
    description: "Paid stock music, client-supplied track, or trending platform audio.",
    isBlocker: true,
    reworkRisk: "Medium",
    defaultQuestion: "How should we handle background music licensing?",
    suggestedOptions: ["A) Royalty-free library (Artlist/Epidemic)", "B) Client supplies licensed track", "C) No music / add audio in-app"],
    confirmedPatterns: [/\b(artlist|epidemic sound|royalty[\s-]free|licensed track|no music|we have music)\b/i],
  },
  {
    id: "video_turnaround",
    domain: "video_motion",
    label: "Turnaround Time",
    description: "First cut and final export deadlines.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "When do you need the first cut and final delivery?",
    suggestedOptions: ["A) 48–72 hours after footage", "B) 1 week turnaround", "C) Fixed campaign publish date"],
    confirmedPatterns: [/\b(\d+\s*(?:hours?|hrs?|days?|weeks?)|by\s+(monday|tuesday|wednesday|thursday|friday|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))\b/i],
    unclearKeywords: ["asap", "quickly", "fast", "soon", "urgent", "rush"],
  },
  {
    id: "video_revisions",
    domain: "video_motion",
    label: "Revision Rounds & Budget",
    description: "Included edit rounds and approved fee envelope.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "Confirm included revision rounds and budget range?",
    suggestedOptions: ["A) 2 rounds, $300–$800", "B) 2 rounds, $800–$2,000", "C) Monthly editing retainer"],
    confirmedPatterns: [/\b(\d+\s+revision(s|\s+rounds?)|(?:\$|USD|EUR|GBP|₹)\s*[\d,]+)/i],
  },

  // --- MOBILE APP / SAAS (8 dimensions) ---
  {
    id: "mobile_platforms",
    domain: "mobile_saas",
    label: "Target Platforms",
    description: "iOS, Android, Web app, or cross-platform scope.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "Which platforms must ship in v1?",
    suggestedOptions: ["A) iOS + Android (React Native/Flutter)", "B) Web SaaS only", "C) iOS first, Android later"],
    confirmedPatterns: [/\b(ios|android|cross[\s-]platform|react native|flutter|web app|desktop|both platforms)\b/i],
  },
  {
    id: "mobile_auth_roles",
    domain: "mobile_saas",
    label: "Auth & User Roles",
    description: "Login methods and role permissions (user, admin, team).",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "What login methods and user roles are needed?",
    suggestedOptions: ["A) Email/Google login, single role", "B) Multi-role (User + Admin)", "C) Team orgs + SSO/RBAC"],
    confirmedPatterns: [/\b(oauth|google login|apple sign[\s-]in|rbac|admin role|multi[\s-]tenant|email\s*\+?\s*password|no login)\b/i],
  },
  {
    id: "mobile_core_screens",
    domain: "mobile_saas",
    label: "Core Screens & Flows",
    description: "Concrete list of primary user journeys in v1 MVP.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "Can you list the 3–5 core user flows required for MVP launch?",
    suggestedOptions: ["A) 5–8 core screens (MVP)", "B) 10–15 screens incl. settings", "C) Full Figma flows ready"],
    confirmedPatterns: [/\b(\d+\s*screens?|onboarding|checkout flow|dashboard|notifications|chat|profile)\b/i],
    unclearKeywords: ["simple", "basic", "easy", "mvp"],
  },
  {
    id: "mobile_integrations",
    domain: "mobile_saas",
    label: "Third-Party APIs & Payments",
    description: "External services (Stripe, Firebase, maps, AI APIs, webhooks).",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "Which external APIs, payment gateways, or existing backends connect to this app?",
    suggestedOptions: ["A) Standalone (no external APIs)", "B) Stripe subscriptions + email", "C) Custom existing REST/GraphQL API"],
    confirmedPatterns: [/\b(stripe|firebase|supabase|twilio|sendgrid|google maps|rest api|graphql|webhook|existing backend)\b/i],
  },
  {
    id: "mobile_store_publishing",
    domain: "mobile_saas",
    label: "Store Publishing & Accounts",
    description: "Who handles Apple App Store / Google Play submission and review.",
    isBlocker: true,
    reworkRisk: "Medium",
    defaultQuestion: "Do you have Apple/Google developer accounts and want store submission included?",
    suggestedOptions: ["A) Client accounts ready, include submission", "B) TestFlight/APK handoff only", "C) Web deploy only (no stores)"],
    confirmedPatterns: [/\b(app store|play store|testflight|apk|ipa|developer account|store submission)\b/i],
  },
  {
    id: "mobile_post_launch",
    domain: "mobile_saas",
    label: "Post-Launch Support",
    description: "Warranty bug-fix period and maintenance expectations.",
    isBlocker: false,
    reworkRisk: "Medium",
    defaultQuestion: "What post-launch bug-fix window or retainer do you expect?",
    suggestedOptions: ["A) 14-day bug-fix warranty", "B) 30-day warranty + optional retainer", "C) Dedicated monthly support"],
    confirmedPatterns: [/\b(\d+[\s-]day\s+(support|warranty)|retainer|maintenance|no ongoing support)\b/i],
  },
  {
    id: "mobile_deadline",
    domain: "mobile_saas",
    label: "MVP Deadline",
    description: "Target beta or public launch date.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "What is your target date for beta testing and public launch?",
    suggestedOptions: ["A) 4–6 weeks beta", "B) 8–12 weeks MVP", "C) Flexible / milestone-based"],
    confirmedPatterns: [/\b(\d+\s+(weeks?|months?)|by\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|q[1-4]\s*20\d{2})\b/i],
    unclearKeywords: ["asap", "quickly", "soon", "fast", "urgent"],
  },
  {
    id: "mobile_budget",
    domain: "mobile_saas",
    label: "Budget Range",
    description: "Total approved MVP budget envelope.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "What budget range is allocated for the v1 build?",
    suggestedOptions: ["A) $5k–$12k", "B) $12k–$25k", "C) $25k+"],
    confirmedPatterns: [/(?:\$|USD|EUR|GBP|₹|INR)\s*[\d,]+\s*k?\b/i],
  },

  // --- COPYWRITING / AUTOMATION (6 dimensions) ---
  {
    id: "copy_tone_channel",
    domain: "copywriting_automation",
    label: "Tone, Channel & Tools",
    description: "Target channel, voice guidelines, or automation stack (Zapier/Make/n8n).",
    isBlocker: true,
    reworkRisk: "Medium",
    defaultQuestion: "Which channel/platform and tone (or automation tools) are in scope?",
    suggestedOptions: ["A) Landing page / Email (conversational)", "B) Zapier / Make / n8n workflow", "C) B2B authoritative / technical docs"],
    confirmedPatterns: [/\b(zapier|make\.com|n8n|hubspot|airtable|slack|newsletter|email|linkedin|landing page|friendly tone|formal tone)\b/i],
  },
  {
    id: "copy_volume",
    domain: "copywriting_automation",
    label: "Volume / Workflow Count",
    description: "Exact word count, email count, or number of automated scenarios.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "What exact volume is needed (word count, # of emails, or # of workflows)?",
    suggestedOptions: ["A) 1 workflow / 1 landing page", "B) 5-email sequence / 3 workflows", "C) Monthly batch package"],
    confirmedPatterns: [/\b(\d+\s*(?:words?|emails?|articles?|blogs?|posts?|workflows?|scenarios?|zaps?))\b/i],
  },
  {
    id: "copy_source_triggers",
    domain: "copywriting_automation",
    label: "Source Data / Triggers",
    description: "Brief inputs, SME interviews, or exact trigger-action events.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "What source materials or trigger events feed this deliverable?",
    suggestedOptions: ["A) Existing notes/outline ready", "B) 30-min kickoff interview", "C) Webhook / form submission trigger"],
    confirmedPatterns: [/\b(trigger|webhook|when a (lead|form|order)|outline ready|source doc|interview)\b/i],
  },
  {
    id: "copy_approval_owner",
    domain: "copywriting_automation",
    label: "Approval Owner & Revisions",
    description: "Single decision-maker who signs off and revision cap.",
    isBlocker: true,
    reworkRisk: "Medium",
    defaultQuestion: "Who has final sign-off and how many revision rounds apply?",
    suggestedOptions: ["A) 1 owner, 2 revision rounds", "B) Team review, 1 consolidated round", "C) Staging test sign-off"],
    confirmedPatterns: [/\b(final approval|sign[\s-]off|\d+\s+revision|approved by)\b/i],
  },
  {
    id: "copy_handover_format",
    domain: "copywriting_automation",
    label: "Handover Format & Metrics",
    description: "Google Doc, CMS upload, JSON blueprint, and success KPI.",
    isBlocker: false,
    reworkRisk: "Low",
    defaultQuestion: "How should finals be handed over and what defines success?",
    suggestedOptions: ["A) Google Doc / Notion", "B) Live in your tool + walkthrough video", "C) Exported JSON + documentation"],
    confirmedPatterns: [/\b(google doc|notion|markdown|cms upload|blueprint|json|loom|walkthrough|open rate|conversion)\b/i],
  },
  {
    id: "copy_deadline",
    domain: "copywriting_automation",
    label: "Deadline & Budget",
    description: "Target delivery date and approved fee envelope.",
    isBlocker: true,
    reworkRisk: "High",
    defaultQuestion: "What is your delivery deadline and budget range?",
    suggestedOptions: ["A) 1 week, $500–$1,500", "B) 2–3 weeks, $1,500–$4,000", "C) Ongoing monthly retainer"],
    confirmedPatterns: [/\b(\d+\s+(days?|weeks?)|by\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|(?:\$|USD|EUR|GBP|₹)\s*[\d,]+)/i],
    unclearKeywords: ["asap", "quickly", "soon", "fast", "urgent"],
  },
];

export interface SampleRequest {
  id: string;
  pillLabel: string;
  title: string;
  domain: DomainKey;
  text: string;
  sampleFollowUp?: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: "sample_web",
    pillLabel: "Web",
    title: "Studio Website (Vague 1-liner)",
    domain: "web_development",
    text: "Hey, can you build a modern website quickly for our studio?",
    sampleFollowUp:
      "Hey! Good questions — here are the details:\n- Pages: 5 pages (Home, About, Work, Services, Contact)\n- Features: Contact form + Calendly booking widget\n- Style: Clean minimal editorial layout like linear.app — we have our logo and brand guide ready\n- Copy & assets: We will provide all final copy and studio photos before kickoff\n- Hosting & domain: Domain is already owned on Namecheap, deploy on Vercel\n- Deadline: Launch by March 20, 2027\n- Budget: $4,500–$5,500 USD\n- Sign-off: 2 revision rounds + staging approval before going live\n- CMS: Not sure yet, maybe later",
  },
  {
    id: "sample_design",
    pillLabel: "Design",
    title: "Brand Refresh (WhatsApp Dump)",
    domain: "brand_ui_ux",
    text: `[14/12, 09:41] Maya: Hey! We need a fresh clean logo and full brand refresh for our coffee roastery ASAP
[14/12, 09:42] Maya: Something super sleek and modern, not boring lol
[14/12, 09:44] Maya: Need Figma files and SVG/PNG exports so our printer can use them. Will share moodboard soon!
[14/12, 09:45] Maya: Let me know a quick quote`,
  },
  {
    id: "sample_video",
    pillLabel: "Video",
    title: "Product Launch Reels",
    domain: "video_motion",
    text: "Need 3 punchy launch reels edited fast for Instagram Reels and TikTok (9:16 vertical, ~30 seconds each). We have 45 minutes of 4K raw footage in Google Drive. Can you make them look super professional with nice captions and music? Budget around $900.",
  },
  {
    id: "sample_mobile",
    pillLabel: "Mobile",
    title: "Fitness Coaching App MVP",
    domain: "mobile_saas",
    text: "Hi team, looking for a simple mobile app MVP for iOS and Android where our personal trainers can message clients and assign workouts. Needs Google login and Stripe subscriptions. Want it ready soon — let's keep the UX really intuitive and easy to use. Reach out to alex@peakfit.example or +1 555-234-8910.",
  },
];

export function getDimensionsForDomain(domain: DomainKey): MasterDimension[] {
  return MASTER_DIMENSIONS.filter((d) => d.domain === domain);
}

export function getPrunedDimensions(domain: DomainKey) {
  const activeLabel = DOMAINS[domain].label;
  return MASTER_DIMENSIONS.filter((d) => d.domain !== domain).map((d) => ({
    id: d.id,
    label: d.label,
    domain: d.domain,
    reason: `Pruned — ${DOMAINS[d.domain].shortLabel} dimension not active for ${activeLabel}`,
  }));
}

export function detectDomainFromText(text: string): DomainKey {
  const lower = text.toLowerCase();
  let bestDomain: DomainKey = "web_development";
  let bestScore = -1;

  for (const domain of Object.values(DOMAINS)) {
    let score = 0;
    for (const kw of domain.keywords) {
      if (lower.includes(kw)) {
        score += kw.includes(" ") ? 2.5 : 1.5;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestDomain = domain.key;
    }
  }
  return bestDomain;
}
