import type { Metadata } from "next";
import { Syne, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Navbar } from "@/components/layout/Navbar";
import { NavbarSpacer } from "@/components/layout/NavbarSpacer";
import { ScrollToTop } from "@/components/ScrollToTop";
import { OnboardingGate } from "@/components/OnboardingGate";
import { ThemeInit } from "@/components/layout/ThemeInit";

// Hanken Grotesk — body/UI font for the bright theme
const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

// Syne — display font for all headings in the bright theme
const syne = Syne({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-fraunces",
});

export const metadata: Metadata = {
  title: "StageLink | The Entertainment Talent Network",
  description: "Discover talent, build your professional portfolio, and get hired in the entertainment industry.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "font-sans theme-light",
        hanken.variable,
        syne.variable,
      )}
    >
      <head>
        {/* Force the bright theme before first paint (light-only app) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.add('theme-light');`,
          }}
        />
      </head>
      <body suppressHydrationWarning className="font-sans antialiased bg-background text-foreground min-h-screen flex flex-col overflow-x-hidden">
        <ThemeInit />
        <ScrollToTop />
        <OnboardingGate />
        <Navbar />
        <NavbarSpacer />
        <main className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}