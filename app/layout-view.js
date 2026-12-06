"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState } from "react";

const Layout = createContext(null);

export function LayoutView({ layout, preview, children }) {
  const [draft, setDraft] = useState(layout);
  useEffect(() => {
    if (!preview || window.parent === window) return;
    function receive(event) {
      if (event.origin === location.origin && event.source === parent && event.data?.type === "layout-draft")
        setDraft(event.data.layout);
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
  return <Layout.Provider value={preview ? draft : layout}>{children}</Layout.Provider>;
}

export function LayoutText({ field }) {
  const layout = useContext(Layout);
  return <span data-layout-field={field}>{layout.headings[field]}</span>;
}

export function PublicationMenu() {
  const { menu } = useContext(Layout);
  return <nav aria-label="मुख्य नेविगेशन">{menu.map(({ href, label }) =>
    <Link key={href} href={href} data-layout-field={"menu-" + href}>{label}</Link>
  )}</nav>;
}

export function HomeSections({ front, picks, popular }) {
  const { sections } = useContext(Layout);
  const blocks = { front, picks, popular };
  return sections.filter(section => section.visible).map(({ id }) => <div key={id}>{blocks[id]}</div>);
}
