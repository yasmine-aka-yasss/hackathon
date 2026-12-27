export const EVENT = {
  name: "Hackathon",
  fullName: "CyberTrace Hackathon",
  club: "CyberTrace",
  tagline: "Build boldly. Ship before the clock runs out.",
  description:
    "A team-based project competition where designers, developers and problem solvers come together to turn an unexpected challenge into a working product.",
  timezone: "Africa/Tunis",
  minTeamSize: 2,
  maxTeamSize: 5,
  storageBucket: "presentations",
} as const;

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/register", label: "Registration" },
  { href: "/ticket", label: "Ticket" },
  { href: "/project", label: "Project" },
  { href: "/submission", label: "Submission" },
  { href: "/schedule", label: "Schedule" },
  { href: "/about", label: "About" },
] as const;

export const CLUB = {
  mission:
    "CyberTrace exists to help students learn by building. We run hands-on workshops, capture-the-flag challenges and team competitions that turn curiosity into real engineering skills.",
  activities: [
    "Weekly hands-on workshops in web, security, systems and design",
    "Capture-the-flag and problem-solving challenges",
    "Mentorship from alumni and industry practitioners",
    "Team-based hackathons and project showcases",
  ],
  pastEvents: [
    { name: "CyberTrace CTF 2025", detail: "120+ participants, 24 challenges across web, crypto and forensics." },
    { name: "Build Night #04", detail: "38 prototypes shipped in one evening with mentor feedback." },
    { name: "Secure Web Workshop", detail: "Hands-on session on authentication, RLS and threat modelling." },
  ],
  achievements: [
    "600+ students reached since founding",
    "30+ open-source student projects published",
    "12 national and regional competition awards",
  ],
  socials: [
    { label: "GitHub", href: "https://github.com/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
    { label: "Instagram", href: "https://www.instagram.com/" },
    { label: "X / Twitter", href: "https://x.com/" },
  ],
  contactEmail: "contact@cybertrace.club",
} as const;

export const ADMIN_LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/teams", label: "Teams & Members" },
  { href: "/admin/submissions", label: "Submissions" },
  { href: "/admin/project", label: "Project & Settings" },
  { href: "/admin/schedule", label: "Schedule" },
  { href: "/admin/announcements", label: "Announcements" },
  { href: "/admin/qr", label: "QR Verification" },
  { href: "/admin/attendance", label: "Attendance" },
  { href: "/admin/blacklist", label: "Email Blacklist" },
] as const;
