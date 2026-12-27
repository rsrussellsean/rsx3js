/** Everything the site says about Russell. Facts come from his resume or from him; nothing here is guessed. */
export const NAME = "Russell Sean Gonzalve";
export const EMAIL = "russell.sean.rs@gmail.com";
export const GITHUB = "https://github.com/rsrussellsean";
export const LINKEDIN = "https://www.linkedin.com/in/russell-sean-gonzalve/";

export interface Job { company: string; role: string; dates: string; points: string[] }
export const JOBS: Job[] = [
  { company: "LibC Technologies", role: "Software Engineer & QA Automation Lead", dates: "Oct 2025 – Present", points: [
    "Built a certificate management and document-signing web app with Java Spring Boot, HTMX and PostgreSQL.",
    "Built and shipped an e-commerce web app with Spring Boot and React.",
    "Leads QA automation across several applications with Selenium WebDriver and REST Assured, and mentors QA engineers.",
  ] },
  { company: "Accenture", role: "Software Engineer", dates: "Sep 2023 – Oct 2025", points: [
    "Built responsive React web apps from Figma designs, with REST APIs on Node.js and Express.",
    "Repaired and maintained 500+ Selenium and Cypress test scripts, cutting manual testing effort by 80%.",
  ] },
  { company: "Sun Asterisk Philippines", role: "Full Stack Web Developer Intern", dates: "Jul 2022 – Aug 2022", points: [
    "Built a working web app with React and Django in six weeks.",
  ] },
];
export const EDUCATION = { school: "Cebu Institute of Technology – University", degree: "BS Computer Science", dates: "2019 – 2023", honour: "Dean’s List 2019 – 2022" };
export const SKILLS = [
  { name: "Frontend", items: ["React", "Next.js", "TypeScript", "Tailwind CSS"] },
  { name: "Backend", items: ["Node.js", "Spring Boot", "Django", "PostgreSQL"] },
  { name: "Automation", items: ["Selenium", "Java", "REST Assured", "JUnit / TestNG"] },
  { name: "Tools", items: ["Git", "Docker", "Azure DevOps", "Postman"] },
];
/** What he says in About, one list per scene. */
export const PANELS: string[][] = [
  ["Hey, I’m Russell!", "A software engineer based in Cebu, Philippines.", "I build websites and automate software testing.", "I also love creating games and digital experiences."],
  ["I studied Computer Science at CIT-U.", "I made the Dean’s List."],
  ["First steps: an internship at Sun Asterisk.", "Then two years building and testing software at Accenture.", "Now I lead QA automation at LibC Technologies."],
  SKILLS.map((s) => `${s.name}: ${s.items.join(", ")}`),
  ["Enough about me.", "Let me show you what I’ve built."],
];
