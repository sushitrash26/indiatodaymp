import "@fontsource/hind/400.css";
import "@fontsource/hind/600.css";
import "@fontsource/hind/700.css";
import "@fontsource/tiro-devanagari-hindi/400.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "./style.css";
export const viewport = { themeColor: "#D31017" };
export const metadata = {
  title: { default: "इंडिया टुडे एमपी | MP हिंदी News — ग्वालियर व मध्य प्रदेश की ताज़ा खबरें", template: "%s | इंडिया टुडे एमपी" },
  icons: { icon: "/india-today-mp-icon.jpg", apple: "/india-today-mp-icon.jpg" },
  alternates: { types: { "application/rss+xml": "https://indiatodaymp.com/feed/" } },
  openGraph: { siteName: "इंडिया टुडे एमपी", locale: "hi_IN", type: "website" },
  description: "मध्य प्रदेश और ग्वालियर की ताज़ा खबरें, राजनीति, प्रशासन, अपराध, शिक्षा, स्वास्थ्य, नौकरी और खेल समाचार हिंदी में।",
};
export default function RootLayout({ children }) {
  return (
    <html lang="hi">
      <body>{children}</body>
    </html>
  );
}
