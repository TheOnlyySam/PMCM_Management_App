import type { Metadata } from "next";
import { DM_Sans, Urbanist } from "next/font/google";
import { AppStoreProvider } from "@/lib/app-store";
import "./globals.css";

const bodyFont = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body"
});

const headingFont = Urbanist({
  subsets: ["latin"],
  variable: "--font-heading"
});

export const metadata: Metadata = {
  title: "PMCM Management App",
  description: "Preventive and corrective maintenance workflow with dashboards, scheduling, and exportable reports."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bodyFont.variable} ${headingFont.variable}`}>
      <body>
        <AppStoreProvider>{children}</AppStoreProvider>
      </body>
    </html>
  );
}
