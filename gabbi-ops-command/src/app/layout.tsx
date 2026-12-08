import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Gabbi Ops Command — Executive & Clinical Operations Control Tower",
  description:
    "Control tower and SOP execution platform for scaling breast cancer risk assessment and care navigation toward $100M ARR.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-ivory font-sans">{children}</body>
    </html>
  );
}
