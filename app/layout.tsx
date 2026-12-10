import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { MotionProvider } from "@/components/motion-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenDes: a beautiful website doesn’t have to be expensive",
  description:
    "Describe your business in one message. OpenDes designs a website made for it and publishes it free, with no monthly bill.",
  openGraph: {
    title: "OpenDes: a beautiful website doesn’t have to be expensive",
    description:
      "A website designed for your shop, clinic, classes or startup, from one message. Building and publishing are free, with no monthly bill.",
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
