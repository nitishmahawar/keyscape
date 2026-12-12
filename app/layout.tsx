import type { Metadata } from "next";
import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./globals.css";
import { description, indexable, siteUrl, title } from "./site";

const image = {
  url: new URL("/keyscape-midnight.png", siteUrl).href,
  width: 1200,
  height: 630,
  alt: "Keyscape typing practice and speed tests with a Midnight mechanical keyboard and cyan accent keys",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "Keyscape",
  alternates: { canonical: siteUrl },
  robots: { index: indexable, follow: true },
  openGraph: {
    type: "website",
    siteName: "Keyscape",
    url: siteUrl,
    title,
    description,
    images: [image],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [image],
  },
  icons: {
    icon: { url: "/keyscape.svg?v=2", type: "image/svg+xml" },
    apple: { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Keyscape",
  description,
  url: siteUrl,
  image: image.url,
  inLanguage: "en",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires JavaScript",
  featureList: [
    "Timed typing tests with words per minute and accuracy",
    "Untimed Zen practice",
    "Quotes and custom text",
    "Interactive 60%, 75% and TKL keyboards",
    "Recorded Cherry MX Brown, Blue and Red switch sounds",
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
        {children}
      </body>
    </html>
  );
}
