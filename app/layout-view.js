"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Zap } from "lucide-react";
import { Brand, StoryLink, Timeline } from "@/app/components";
import { layoutStyleVars, normalizeLayout } from "@/lib/layout-options";

const Layout = createContext(null);

export function LayoutView({ layout, preview, children }) {
  const [draft, setDraft] = useState(() => normalizeLayout(layout));
  useEffect(() => {
    if (!preview || window.parent === window) return;
    function receive(event) {
      if (event.origin === location.origin && event.source === parent && event.data?.type === "layout-draft")
        setDraft(normalizeLayout(event.data.layout));
    }
    function select(event) {
      const field = event.target.closest("[data-layout-field]")?.dataset.layoutField;
      if (event.target.closest("a")) event.preventDefault();
      if (field) parent.postMessage({ type: "layout-select", field }, location.origin);
    }
    window.addEventListener("message", receive);
    document.addEventListener("click", select, true);
    parent.postMessage({ type: "layout-ready" }, location.origin);
    return () => {
      window.removeEventListener("message", receive);
      document.removeEventListener("click", select, true);
    };
  }, [preview]);
  return <Layout.Provider value={preview ? draft : normalizeLayout(layout)}>{children}</Layout.Provider>;
}

export function LayoutPublication({ preview, hasCookie, initialDark, children }) {
  const layout = useContext(Layout);
  const darkByClass = preview
    ? !hasCookie && layout.brand?.defaultTheme === "dark"
    : layout.widgets?.themeSwitch === false && initialDark;
  const baseClass = preview ? "publication layout-preview" : "publication";
  const themeClass = darkByClass ? " theme-dark" : "";
  return (
    <div className={baseClass + themeClass} style={layoutStyleVars(layout.brand)}>
      {children}
    </div>
  );
}

export function LayoutText({ field }) {
  const layout = useContext(Layout);
  return <span data-layout-field={field}>{layout.headings[field]}</span>;
}

export function LayoutBrand() {
  const layout = useContext(Layout);
  return (
    <Brand
      name={<span data-layout-field="name">{layout.headings.name}</span>}
      tagline={<span data-layout-field="tagline">{layout.headings.tagline}</span>}
      logo={layout.brand?.logo}
    />
  );
}

export function LayoutLocation() {
  const layout = useContext(Layout);
  return <span data-layout-field="location">{layout.topBar?.location}</span>;
}

export function LayoutWidget({ name, children }) {
  const layout = useContext(Layout);
  if (layout.widgets?.[name] === false) return null;
  return children;
}

export function LayoutBreaking({ latest }) {
  const layout = useContext(Layout);
  const b = layout.breaking || {};
  const label = b.label || "ब्रेकिंग";
  const text = b.text?.trim() || latest.title;
  const customHref = b.href?.trim();

  return (
    <div className="flash" data-layout-field="breaking">
      <Link href="/updates">
        <Zap size={16} fill="currentColor" /> {label}
      </Link>
      {customHref ? (
        customHref.startsWith("/") ? (
          <Link href={customHref}>{text}</Link>
        ) : (
          <a href={customHref} target="_blank" rel="noopener noreferrer">{text}</a>
        )
      ) : (
        <StoryLink story={latest} slot="flash">
          {text}
        </StoryLink>
      )}
      <ArrowRight size={17} />
    </div>
  );
}

export function PublicationMenu() {
  const { menu } = useContext(Layout);
  const pathname = usePathname();
  return (
    <nav aria-label="मुख्य नेविगेशन">
      {menu.map(({ href, label }) => {
        const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
        return href.startsWith("/") ? (
          <Link
            key={href}
            href={href}
            className={active ? "active" : undefined}
            aria-current={active ? "page" : undefined}
            data-layout-field={"menu-" + href}
          >
            {label}
          </Link>
        ) : (
          <a
            key={href}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            data-layout-field={"menu-" + href}
          >
            {label}
          </a>
        );
      })}
    </nav>
  );
}

export function LayoutFooter() {
  const layout = useContext(Layout);
  const f = layout.footer || {};
  const socialLinks = [
    ["whatsapp", "WhatsApp", f.social?.whatsapp],
    ["youtube", "YouTube", f.social?.youtube],
    ["instagram", "Instagram", f.social?.instagram],
    ["facebook", "Facebook", f.social?.facebook],
  ].filter(([, , url]) => typeof url === "string" && url.trim());

  return (
    <footer>
      <div className="wrap">
        <LayoutBrand />
        <div className="footer-meta">
          <span data-layout-field="footer-tagline">{f.tagline}</span>
          {f.copyright?.trim() && <small>{f.copyright}</small>}
        </div>
        {socialLinks.length > 0 && (
          <div className="footer-social">
            {socialLinks.map(([id, label, href]) => (
              <a key={id} href={href} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            ))}
          </div>
        )}
        {f.showRss !== false && <a href="https://indiatodaymp.com/feed/">RSS फ़ीड</a>}
        <Link href="/admin">
          न्यूज़रूम <ArrowUpRight size={15} />
        </Link>
      </div>
    </footer>
  );
}

export function LayoutTimeline({ items }) {
  const layout = useContext(Layout);
  const count = layout.counts?.updates || 3;
  return <Timeline items={items.slice(0, count)} />;
}

export function HomeSections({ front, picks, popular, showcase }) {
  const { sections } = useContext(Layout);
  const blocks = { front, picks, popular };
  return (
    <>
      {sections
        .filter((section) => section.visible)
        .map(({ id }) => (
          <div key={id}>{blocks[id]}</div>
        ))}
      {showcase}
    </>
  );
}
