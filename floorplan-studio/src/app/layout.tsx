import type { Metadata } from "next";
import { SchematicDisclaimer } from "@/components/SchematicDisclaimer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Floorplan Studio",
  description: "Generate, inspect, edit and version schematic floor plans.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-50 font-sans text-stone-900 antialiased">
        <SchematicDisclaimer />
        {children}
      </body>
    </html>
  );
}
