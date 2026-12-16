import localFont from "next/font/local";
import "./globals.css";
import SiteNav from "./components/SiteNav";

const editorial = localFont({
  src: [
    { path: "../public/fonts/PPEditorialNew-Regular.woff", weight: "400", style: "normal" },
    { path: "../public/fonts/PPEditorialNew-Italic.woff", weight: "400", style: "italic" },
    { path: "../public/fonts/PPEditorialNew-Ultrabold.woff", weight: "800", style: "normal" },
  ],
  variable: "--font-editorial",
  display: "swap",
  fallback: ["Times New Roman", "serif"],
});

const description = "We research frontier technology's social impact.";

export const metadata = {
  title: { default: "Manifold Research", template: "%s · Manifold Research" },
  description,
  metadataBase: new URL("https://manifoldlabs.app"),
  openGraph: { title: "Manifold Research", description, type: "website" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F5F4F0",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={editorial.variable}>
      <body>
        <SiteNav />
        <main className="page">{children}</main>
      </body>
    </html>
  );
}
