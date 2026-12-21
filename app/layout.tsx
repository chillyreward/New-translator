import type { Metadata, Viewport } from "next";
import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/literata";
import "@/styles/globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { StoreProvider } from "@/lib/store";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Jambo TV — AI Kikuyu Model",
  description: "AI-powered Kikuyu language tools. Translate English and Kiswahili into Gĩkũyũ instantly. Powered by Jambo TV.",
  keywords: [
    "Jambo TV",
    "Kikuyu AI",
    "Kikuyu translation",
    "Gikuyu translator",
    "AI translation Kenya",
    "Kiswahili to Kikuyu",
    "African language AI",
    "Kikuyu language tools",
    "Gĩkũyũ AI model",
  ],
  openGraph: {
    title: "Jambo TV — AI Kikuyu Model",
    description: "AI-powered Kikuyu language tools. Translate English and Kiswahili into Gĩkũyũ instantly.",
    url: "https://jambokikuyu.com",
    siteName: "Jambo TV",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Jambo TV — AI Kikuyu Model",
    description: "AI-powered Kikuyu language tools by Jambo TV.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export const viewport: Viewport = { themeColor: "#0b4a52" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="font-sans text-ink bg-chalk dark:bg-slate-950 dark:text-slate-50 transition-colors"
      >
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <StoreProvider>
            {children}
          </StoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
