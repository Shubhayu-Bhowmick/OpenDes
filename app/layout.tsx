import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque/wdth.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenDes: your business website from one message",
  description:
    "Tell OpenDes what you sell and where you are. Get a fast, good-looking website in Hindi or English. Pay once, from Rs 499.",
  openGraph: {
    title: "OpenDes: your business website from one message",
    description:
      "A fast, good-looking website for your shop, clinic, classes or startup. Built from one message, priced for Indian businesses.",
    type: "website",
    locale: "en_IN",
  },
};

export const viewport: Viewport = {
  themeColor: "#f2f3ee",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
