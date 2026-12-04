import { PostHogProvider } from "@/components/PostHogProvider";
import TQProvider from "@/components/TQProvider";
import { NdToaster } from "@/naadha/ui/NdToaster";
import { IS_DEMO_MODE } from "@/lib/demo";
import { cn } from "@/lib/utils";
import { buildTokens, noFlashScript } from "@/theme/apply";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { DEFAULT_SETTINGS } from "@/theme/presets";
import { Analytics } from "@vercel/analytics/react";
import type { Metadata, Viewport } from "next";
import { Geist_Mono, Instrument_Sans } from "next/font/google";
import "./globals.css";

const ui = Instrument_Sans({ variable: "--font-ui", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NAADHA",
  description: "Listen together, in perfect time. NAADHA turns every device into one synchronized speaker.",
  keywords: ["music", "sync", "audio", "listening room", "real-time"],
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "NAADHA" },
};

export const viewport: Viewport = { themeColor: "#050506", colorScheme: "dark light" };

// Server-side default tokens: first paint is already correct for the default theme.
const defaultStyle = buildTokens(DEFAULT_SETTINGS).tokens as React.CSSProperties;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" data-btn="solid" style={defaultStyle} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashScript() }} />
      </head>
      <body className={cn(ui.variable, mono.variable, "antialiased font-sans")}>
        <ThemeProvider>
          <PostHogProvider>
            <TQProvider>
              {children}
              <NdToaster />
              {/* Vercel Analytics only exists on Vercel; elsewhere its script would 404 */}
              {!IS_DEMO_MODE && process.env.VERCEL === "1" && <Analytics />}
            </TQProvider>
          </PostHogProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
