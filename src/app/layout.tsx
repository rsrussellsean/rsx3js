import type { Metadata } from "next";
import "./base.css";

export const metadata: Metadata = {
  title: "Russell Sean Gonzalve | RSX",
  description: "Russell Sean Gonzalve is a full-stack engineer and QA automation lead in Cebu, Philippines. See his background, projects and contact details.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
