import Link from "next/link";
import {
  Search,
  Radio,
  MapPin,
  CalendarDays,
} from "lucide-react";
import { stamp } from "@/app/components";
import {
  LayoutView,
  LayoutPublication,
  LayoutBrand,
  LayoutLocation,
  LayoutWidget,
  LayoutFooter,
  PublicationMenu,
} from "@/app/layout-view";
import { publishedLayout } from "@/lib/publication-layout";
import { posts } from "@/lib/store";
import AdPlaceholder from "@/app/ad-placeholder";
import { cookies } from "next/headers";
import ThemeSwitch from "./theme-switch";
import Tracker from "@/app/tracker";
import PageMotion from "./page-motion";
import TopAudioBriefing from "./top-audio";
import { Suspense } from "react";

export default async function PaperShell({ children, preview = false }) {
  const { layout } = await publishedLayout();
  const cookieTheme = (await cookies()).get("paper_theme")?.value;
  const hasCookie = cookieTheme === "dark" || cookieTheme === "light";
  const dark = hasCookie
    ? cookieTheme === "dark"
    : layout.brand?.defaultTheme === "dark";
  const allPosts = await posts();
  const pinned = layout.pinnedLeadSlug
    ? allPosts.find((s) => s.slug === layout.pinnedLeadSlug)
    : null;
  const featured = allPosts.find((s) => s.featured);
  const demoLead = featured?.slug === "delimitation-debate" && featured.version === 1;
  const lead = pinned || (demoLead
    ? allPosts.find((s) => s.feedManaged) || featured
    : featured || allPosts[0]);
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
    <LayoutPublication preview={preview} hasCookie={hasCookie} initialDark={dark}>
      <a className="skip" href="#content">
        खबरों पर जाएँ
      </a>
      <div className="utility">
        <div className="wrap">
          <span>
            <CalendarDays size={13} /> {stamp(Date.now())}
          </span>
          <span>
            <MapPin size={13} /> <LayoutLocation />
          </span>
          <LayoutWidget name="themeSwitch">
            <ThemeSwitch dark={dark} />
          </LayoutWidget>
        </div>
      </div>
      <header className="wrap mast">
        <LayoutBrand />
        <PublicationMenu />
        <div className="mast-actions">
          <LayoutWidget name="radioLink">
            <Link className="radio" href="/updates">
              <Radio size={16} /> न्यूज़ फ्लैश
            </Link>
          </LayoutWidget>
          <Link className="icon-link" aria-label="खोजें" href="/search">
            <Search size={21} />
          </Link>
        </div>
      </header>
      <LayoutWidget name="audio">
        <TopAudioBriefing stories={topFive} />
      </LayoutWidget>
      <div className="wrap paper-body">
        <AdPlaceholder placement="header" />
        <div className="ad-rail rail-left"><AdPlaceholder placement="rail" /></div>
        <div className="ad-rail rail-right"><AdPlaceholder placement="rail" /></div>
        <Suspense fallback={<main id="content">{children}</main>}>
          <PageMotion disabled={preview}>{children}</PageMotion>
        </Suspense>
        <AdPlaceholder placement="footer" />
      </div>
      <LayoutFooter />
      {!preview && <Suspense>
        <Tracker />
      </Suspense>}
    </LayoutPublication>
    </LayoutView>
  );
}
