import Link from "next/link";
import {
  Search,
  Radio,
  MapPin,
  ArrowUpRight,
  CalendarDays,
} from "lucide-react";
import { Brand, stamp } from "@/app/components";
import { LayoutView, LayoutText, PublicationMenu } from "@/app/layout-view";
import { publishedLayout } from "@/lib/publication-layout";
import { posts } from "@/lib/store";
import AdPlaceholder from "@/app/ad-placeholder";
import { cookies } from "next/headers";
import ThemeSwitch from "./theme-switch";
import Tracker from "@/app/tracker";
import BookTurn from "./book-turn";
import TopAudioBriefing from "./top-audio";
import { Suspense } from "react";

export default async function PaperShell({ children, preview = false }) {
  const { layout } = await publishedLayout();
  const dark = (await cookies()).get("paper_theme")?.value === "dark";
  const allPosts = preview ? [] : await posts();
  const featured = allPosts.find((s) => s.featured);
  const demoLead = featured?.slug === "delimitation-debate" && featured.version === 1;
  const lead = demoLead
    ? allPosts.find((s) => s.feedManaged) || featured
    : featured || allPosts[0];
  const ordered = lead
    ? [lead, ...allPosts.filter((s) => s.slug !== lead.slug)]
    : allPosts;
  const topFive = ordered.slice(0, 5).map(({ slug, title, summary, desk }) => ({
    slug,
    title,
    summary: summary || "",
    desk,
  }));
  return (
    <LayoutView layout={layout} preview={preview}>
    <div className={preview ? "publication layout-preview" : "publication"}>
      <a className="skip" href="#content">
        खबरों पर जाएँ
      </a>
      <div className="utility">
        <div className="wrap">
          <span>
            <CalendarDays size={13} /> {stamp(Date.now())}
          </span>
          <span>
            <MapPin size={13} /> ग्वालियर • मध्य प्रदेश
          </span>
          <ThemeSwitch dark={dark} />
        </div>
      </div>
      <header className="wrap mast">
        <Brand name={<LayoutText field="name" />} tagline={<LayoutText field="tagline" />} />
        <PublicationMenu />
        <div className="mast-actions">
          <Link className="radio" href="/updates">
            <Radio size={16} /> न्यूज़ फ्लैश
          </Link>
          <Link className="icon-link" aria-label="खोजें" href="/search">
            <Search size={21} />
          </Link>
        </div>
      </header>
      {!preview && <TopAudioBriefing stories={topFive} />}
      <div className="wrap paper-body">
        <AdPlaceholder placement="header" />
        <div className="ad-rail rail-left"><AdPlaceholder placement="rail" /></div>
        <div className="ad-rail rail-right"><AdPlaceholder placement="rail" /></div>
        <Suspense fallback={<main id="content">{children}</main>}>
          <BookTurn disabled={preview}>{children}</BookTurn>
        </Suspense>
        <AdPlaceholder placement="footer" />
      </div>
      <footer>
        <div className="wrap">
          <Brand name={<LayoutText field="name" />} tagline={<LayoutText field="tagline" />} />
          <span>ग्वालियर व मध्य प्रदेश का विश्वसनीय हिंदी न्यूज़ पोर्टल</span>
          <a href="https://indiatodaymp.com/feed/">RSS फ़ीड</a>
          <Link href="/admin">
            न्यूज़रूम <ArrowUpRight size={15} />
          </Link>
        </div>
      </footer>
      {!preview && <Suspense>
        <Tracker />
      </Suspense>}
    </div>
    </LayoutView>
  );
}
