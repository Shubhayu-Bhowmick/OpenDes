import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { MotionProvider } from "@/components/motion-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenDes: build your business website by chatting",
  description:
    "Describe your shop, clinic or class in one message. OpenDes builds a fast website in Hindi or English. Build free, publish for Rs 999 once.",
  openGraph: {
    title: "OpenDes: build your business website by chatting",
    description:
      "A fast, good-looking website for your shop, clinic, classes or startup. Built from one message, priced for Indian businesses.",
    type: "website",
    locale: "en_IN",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0b10",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
