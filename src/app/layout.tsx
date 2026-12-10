import type { Metadata } from "next";
import { Newsreader, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { SiteHeader } from "@/components/site-header";

// Self-hosted by next/font: no requests to Google at runtime (DESIGN.md › Type).
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "VitalPulse — Personal Health & Biomarker Tracker",
  description:
    "Upload lab results, extract biomarkers, and get personalized health insights, supplement suggestions, and lifestyle guidance.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${sourceSans.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-[1120px] flex-1 px-6 pt-12 pb-24">
          {children}
        </main>
        <footer className="border-t border-border">
          <div className="mx-auto flex w-full max-w-[1120px] flex-wrap justify-between gap-x-6 gap-y-2 px-6 py-7 text-meta text-muted-foreground">
            <p>
              VitalPulse · Informational use only — not a substitute for professional
              medical advice.
            </p>
            <p>Your data stays local — parsing runs on your own machine.</p>
          </div>
        </footer>
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
