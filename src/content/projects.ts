/** The six framed projects, in gallery order. Descriptions follow the resume, or what the live site plainly shows. */
export interface Project { slug: string; name: string; kind: string; body: string; tools: string; url: string; shots: string[] }
export const PROJECTS: Project[] = [
  { slug: "likhenyo", name: "Likhenyo", kind: "Freelance marketplace", tools: "Next.js · TypeScript · Supabase · Tailwind CSS", url: "https://likhenyo.vercel.app/",
    body: "A marketplace that connects Filipino clients and freelancers. It covers job posts, proposals, bookings, milestone payments, reviews, real-time messages and ID verification.",
    shots: ["/images/projects/likhenyo-1.webp", "/images/projects/likhenyo-2.webp", "/images/projects/likhenyo-3.webp"] },
  { slug: "calvision", name: "CalVision", kind: "Nutrition tracker", tools: "Next.js · TypeScript · Supabase · Tailwind CSS", url: "https://calvision-app.vercel.app/",
    body: "Take a photo of a meal and AI estimates its calories and macros. Daily tracking, personal goals and meal history show how it adds up.",
    shots: ["/images/projects/calvision-1.webp", "/images/projects/calvision-2.webp", "/images/projects/calvision-3.webp"] },
  { slug: "kitchenette", name: "Kat & Perry Kitchenette", kind: "Café website and automation", tools: "n8n · Website", url: "https://katperry.vercel.app/",
    body: "A café website, with n8n workflows behind it for table reservations, orders, low-stock alerts and daily sales reports.",
    shots: ["/images/works/kp1.webp", "/images/assets/kp2.png", "/images/assets/kp3.png", "/images/assets/kp4.png", "/images/assets/kp5.png"] },
  { slug: "sereno", name: "Sereno", kind: "Real estate website", tools: "Web development", url: "https://rsrussellsean.github.io/Real-Estate/",
    body: "A real estate website with home search, services and client testimonials.",
    shots: ["/images/works/realestate.webp", "/images/assets/realestate2.png", "/images/assets/realestate3.png"] },
  { slug: "gym", name: "Gym Trainer", kind: "Fitness website", tools: "Web development", url: "https://rsrussellsean.github.io/gymtrainer/",
    body: "A personal trainer’s website with courses, pricing, a gallery and a blog.",
    shots: ["/images/works/gym.webp", "/images/assets/gym2.png", "/images/assets/gym3.png", "/images/assets/gym4.png"] },
  { slug: "ai", name: "AI Chatbot", kind: "Chat interface", tools: "React", url: "https://rsrussellsean.github.io/AIChat/",
    body: "A chat interface for asking an AI model questions, with suggested prompts to start from.",
    shots: ["/images/works/ai4.webp", "/images/assets/ai1.jpg", "/images/assets/ai2.jpg", "/images/assets/ai3.jpg"] },
];
