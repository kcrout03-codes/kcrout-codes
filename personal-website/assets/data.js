/*
  ─────────────────────────────────────────────────────────────
  EDIT THIS FILE to update your site. Everything visitors see on
  the Projects, Templates and Contact pages comes from here.
  ─────────────────────────────────────────────────────────────
*/

window.SITE = {
  name: "Kendall",
  tagline: "Digital projects, templates and tools, made with care.",
  // Your public contact email. It's shown on the Contact page.
  email: "hello@example.com",
  // Optional: paste a Formspree endpoint (https://formspree.io/f/xxxxxx)
  // so the contact form sends messages to your inbox. Leave it empty
  // and the form opens the visitor's email app instead.
  formEndpoint: "",
  socials: [
    { label: "GitHub", url: "https://github.com/kcrout03-codes" },
    { label: "LinkedIn", url: "https://www.linkedin.com/" },
    { label: "Instagram", url: "https://www.instagram.com/" }
  ]
};

/* Projects: things you've built, designed or launched.
   tags drive the filter buttons. color is the card's accent. */
window.PROJECTS = [
  {
    title: "Habit Garden",
    year: 2026,
    tags: ["Web app"],
    color: "#2a4bff",
    summary: "A small web app for tracking daily habits as a garden that fills in as you keep your streaks.",
    link: "#",
    linkLabel: "View project"
  },
  {
    title: "Recipe Box",
    year: 2026,
    tags: ["Web app", "Design"],
    color: "#ff6b4a",
    summary: "A searchable home for family recipes, with scaling and a shopping list built from your picks.",
    link: "#",
    linkLabel: "View project"
  },
  {
    title: "Studio Brand Kit",
    year: 2025,
    tags: ["Design"],
    color: "#f4b400",
    summary: "Logo, colour palette and type system for a small creative studio, with social templates to match.",
    link: "#",
    linkLabel: "See case study"
  },
  {
    title: "Monthly Budget Dashboard",
    year: 2025,
    tags: ["Data", "Automation"],
    color: "#7a5cff",
    summary: "A dashboard that pulls spending from a spreadsheet and shows where the month went at a glance.",
    link: "#",
    linkLabel: "View project"
  },
  {
    title: "Inbox Zero Workflow",
    year: 2025,
    tags: ["Automation"],
    color: "#00a6a6",
    summary: "A set of email rules and shortcuts that sort, label and summarise incoming mail automatically.",
    link: "#",
    linkLabel: "Read the write-up"
  },
  {
    title: "Personal Website",
    year: 2026,
    tags: ["Web app", "Design"],
    color: "#111111",
    summary: "This site: a hand-coded home for my projects and templates, hosted on GitHub Pages.",
    link: "https://github.com/kcrout03-codes/personal-website",
    linkLabel: "View the code"
  }
];

/* Templates: things people can use or download.
   price can be "Free" or any text like "$12". */
window.TEMPLATES = [
  {
    title: "Weekly Planner",
    format: "Notion",
    price: "Free",
    color: "#2a4bff",
    summary: "A clean weekly view with priorities, a habit tracker and a space for notes.",
    link: "#"
  },
  {
    title: "Content Calendar",
    format: "Google Sheets",
    price: "Free",
    color: "#ff6b4a",
    summary: "Plan posts across platforms with status, due dates and a monthly overview tab.",
    link: "#"
  },
  {
    title: "Project Tracker",
    format: "Notion",
    price: "$12",
    color: "#7a5cff",
    summary: "Projects, tasks and deadlines in one place, with board, timeline and calendar views.",
    link: "#"
  },
  {
    title: "Budget Planner",
    format: "Excel",
    price: "$8",
    color: "#f4b400",
    summary: "Monthly budget with categories, savings goals and charts that update as you type.",
    link: "#"
  },
  {
    title: "Social Media Kit",
    format: "Canva",
    price: "$15",
    color: "#00a6a6",
    summary: "Twenty editable post and story layouts in a consistent, modern style.",
    link: "#"
  },
  {
    title: "Meeting Notes",
    format: "Google Docs",
    price: "Free",
    color: "#111111",
    summary: "A simple agenda, notes and action-items layout you can copy for every meeting.",
    link: "#"
  }
];
