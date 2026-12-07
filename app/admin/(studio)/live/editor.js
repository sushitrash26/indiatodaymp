"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Monitor,
  RotateCcw,
  Smartphone,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { desks } from "@/app/news";
import { defaultLayout, destinations, normalizeLayout, validLayout } from "@/lib/layout-options";
import { COLOR_SWATCHES, STORY_FONTS } from "@/lib/story-fonts";
import { compressImageFile } from "../editor/compress-image";
import { publishLayout } from "./actions";

const headingLabels = {
  name: "Publication name",
  tagline: "Tagline",
  lead: "Lead section heading",
  updates: "Updates section heading",
  picks: "Picks section heading",
  popular: "Most read heading",
};
const sectionLabels = {
  front: "Lead stories & updates",
  picks: "Editor’s picks",
  popular: "Most read",
};
const widgetLabels = {
  ticker: "Top headline ticker (ताज़ा सुर्ख़ियाँ)",
  audio: "Audio news player (आज की 5 खबरें)",
  breaking: "Breaking news bar",
  themeSwitch: "Light / Dark theme toggle",
  radioLink: "News Flash header button",
};

function MoveButtons({ name, index, length, move }) {
  return (
    <>
      <button type="button" aria-label={"Move " + name + " up"} disabled={index === 0} onClick={() => move(-1)}>
        <ArrowUp size={15} />
      </button>
      <button type="button" aria-label={"Move " + name + " down"} disabled={index === length - 1} onClick={() => move(1)}>
        <ArrowDown size={15} />
      </button>
    </>
  );
}

export default function Editor({ initial, version, previous = null, stories = [] }) {
  const [saved, setSaved] = useState(() => normalizeLayout(initial));
  const [draft, setDraft] = useState(() => normalizeLayout(initial));
  const [prevPublished, setPrevPublished] = useState(previous);
  const [revision, setRevision] = useState(version);
  const [status, setStatus] = useState("");
  const [commitUrl, setCommitUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [ready, setReady] = useState(false);
  const [device, setDevice] = useState("desktop");
  const [add, setAdd] = useState("");
  const [customHref, setCustomHref] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [addDesk, setAddDesk] = useState("");
  const frame = useRef(null);
  const logoInput = useRef(null);

  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
  const available = Object.entries(destinations).filter(([url]) => !draft.menu.some((item) => item.href === url));
  const availableDesks = Object.entries(desks).filter(([id]) => !(draft.showcaseDesks || []).includes(id));

  useEffect(() => {
    function receive(event) {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "layout-ready") setReady(true);
      if (event.data?.type === "layout-select" && typeof event.data.field === "string") {
        const input = document.getElementById("edit-" + event.data.field);
        if (!input) return;
        input.closest("details").open = true;
        input.focus();
        input.select?.();
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage({ type: "layout-draft", layout: draft }, location.origin);
  }, [ready, draft]);

  function change(key, value) {
    setDraft((previousState) => ({ ...previousState, [key]: value }));
    setStatus("");
    setCommitUrl("");
  }

  function move(key, index, by) {
    const next = [...draft[key]];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    change(key, next);
  }

  async function uploadLogo(file) {
    if (!file) return;
    setUploadingLogo(true);
    setStatus("");
    try {
      const compressed = await compressImageFile(file, { maxDimension: 800, quality: 0.88 });
      const res = await fetch("/api/media", { method: "POST", body: compressed });
      if (res.status === 403) throw new Error("Session expired. Sign in again.");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Logo upload failed.");
      change("brand", { ...draft.brand, logo: data.url });
      setStatus("Logo updated in preview. Click Publish layout to make it live.");
    } catch (err) {
      setStatus(err?.message || "Could not upload logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  function formatSyncStatus(sync) {
    const github = sync?.github;
    const vercel = sync?.vercel;
    const parts = ["Published live to the website."];
    if (github?.synced) {
      parts.push(github.unchanged ? "GitHub already matched." : "Committed to GitHub.");
    } else if (github?.reason === "missing-token") {
      parts.push("Add GITHUB_TOKEN to auto-commit to GitHub.");
    } else if (github?.error) {
      parts.push(`GitHub sync failed: ${github.error}`);
    }
    if (vercel?.triggered) parts.push("Vercel deploy triggered.");
    else if (vercel?.error) parts.push(`Vercel hook failed: ${vercel.error}`);
    return parts.join(" ");
  }

  async function publish() {
    setBusy(true);
    setCommitUrl("");
    try {
      const result = await publishLayout(draft, revision);
      if (result.error) {
        setStatus(result.error);
        return;
      }
      setRevision(result.version);
      if (result.previous) setPrevPublished(result.previous);
      setSaved(draft);
      setStatus(formatSyncStatus(result.sync));
      setCommitUrl(result.sync?.github?.commitUrl || "");
      frame.current?.contentWindow?.location.reload();
    } catch {
      setStatus("Could not publish. Your changes are still here.");
    } finally {
      setBusy(false);
    }
  }

  const canAddCustomLink =
    customLabel.trim().length > 0 &&
    /^https?:\/\//i.test(customHref.trim()) &&
    !draft.menu.some((m) => m.href === customHref.trim());

  return (
    <>
      <div className="workspace-head">
        <div>
          <span className="studio-label">SITE CUSTOMIZER</span>
          <h1>Live layout</h1>
        </div>
        <div className="layout-actions">
          <div className="view-switch" role="group" aria-label="Preview screen width">
            <button
              type="button"
              aria-label="Desktop preview"
              className={device === "desktop" ? "selected" : ""}
              onClick={() => setDevice("desktop")}
            >
              <Monitor size={15} />
            </button>
            <button
              type="button"
              aria-label="Mobile preview"
              className={device === "mobile" ? "selected" : ""}
              onClick={() => setDevice("mobile")}
            >
              <Smartphone size={15} />
            </button>
          </div>
          {prevPublished && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setDraft(prevPublished);
                setStatus("Loaded previous published layout. Click Publish layout to restore it live.");
              }}
              title="Load the previously published layout"
            >
              <Undo2 size={14} /> Undo last publish
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setDraft(normalizeLayout(defaultLayout));
              setStatus("Reset to default settings. Click Publish layout to apply.");
            }}
          >
            <RotateCcw size={14} /> Reset defaults
          </button>
          <button
            type="button"
            disabled={!dirty || busy}
            onClick={() => {
              setDraft(saved);
              setStatus("");
              setCommitUrl("");
            }}
          >
            Discard
          </button>
          <button
            type="button"
            className="action"
            disabled={busy || !dirty || !validLayout(draft)}
            onClick={publish}
          >
            {busy ? "Publishing…" : "Publish layout"}
          </button>
        </div>
      </div>

      <p role="status" className="notice">
        {status || (dirty ? "Unpublished changes — click Publish layout when ready." : "Click any heading, link, or section in the preview to jump right to its setting.")}
        {commitUrl && (
          <>
            {" "}
            <a href={commitUrl} target="_blank" rel="noopener noreferrer">
              View commit ↗
            </a>
          </>
        )}
      </p>

      <div className="layout-workbench">
        <fieldset disabled={busy} className="layout-controls" aria-label="Layout controls">
          <details open>
            <summary>Brand, Colors &amp; Fonts</summary>
            <label>
              {headingLabels.name}
              <input
                id="edit-name"
                value={draft.headings.name}
                maxLength={96}
                onChange={(e) => change("headings", { ...draft.headings, name: e.target.value })}
              />
            </label>
            <label>
              {headingLabels.tagline}
              <input
                id="edit-tagline"
                value={draft.headings.tagline}
                maxLength={96}
                onChange={(e) => change("headings", { ...draft.headings, tagline: e.target.value })}
              />
            </label>

            <div className="layout-row">
              <label>Site logo</label>
              <div className="layout-logo-box">
                <img src={draft.brand.logo || "/india-today-mp.png"} alt="Logo preview" />
                <div className="layout-actions">
                  <button type="button" disabled={uploadingLogo} onClick={() => logoInput.current?.click()}>
                    <Upload size={14} /> {uploadingLogo ? "Uploading…" : "Change logo"}
                  </button>
                  {draft.brand.logo !== defaultLayout.brand.logo && (
                    <button
                      type="button"
                      onClick={() => change("brand", { ...draft.brand, logo: defaultLayout.brand.logo })}
                    >
                      Default
                    </button>
                  )}
                </div>
              </div>
              <input
                ref={logoInput}
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  uploadLogo(f);
                }}
              />
            </div>

            <div className="layout-row">
              <label>Brand accent color</label>
              <div className="layout-swatches">
                {COLOR_SWATCHES.map(([hex, label]) => (
                  <button
                    key={hex}
                    type="button"
                    className={"layout-swatch" + (draft.brand.accent?.toLowerCase() === hex ? " active" : "")}
                    style={{ background: hex }}
                    title={label}
                    aria-label={label}
                    onClick={() => change("brand", { ...draft.brand, accent: hex })}
                  />
                ))}
                <input
                  aria-label="Custom brand color"
                  type="color"
                  value={draft.brand.accent || "#d31017"}
                  onChange={(e) => change("brand", { ...draft.brand, accent: e.target.value })}
                />
              </div>
            </div>

            <label>
              Default visitor theme
              <select
                value={draft.brand.defaultTheme}
                onChange={(e) => change("brand", { ...draft.brand, defaultTheme: e.target.value })}
              >
                <option value="light">Light paper (default)</option>
                <option value="dark">Dark mode</option>
              </select>
            </label>

            <label>
              Headline font
              <select
                value={draft.brand.displayFont}
                onChange={(e) => change("brand", { ...draft.brand, displayFont: e.target.value })}
              >
                {STORY_FONTS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Body font
              <select
                value={draft.brand.bodyFont}
                onChange={(e) => change("brand", { ...draft.brand, bodyFont: e.target.value })}
              >
                {STORY_FONTS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </details>

          <details>
            <summary>Top Bar &amp; Breaking News</summary>
            <label>
              City / Edition text
              <input
                id="edit-location"
                value={draft.topBar.location}
                maxLength={80}
                onChange={(e) => change("topBar", { ...draft.topBar, location: e.target.value })}
              />
            </label>

            <div className="layout-row">
              <label>Show / hide top tools</label>
              {Object.entries(widgetLabels).map(([key, label]) => (
                <label className="layout-check" key={key}>
                  <input
                    type="checkbox"
                    checked={Boolean(draft.widgets[key])}
                    onChange={() => change("widgets", { ...draft.widgets, [key]: !draft.widgets[key] })}
                  />
                  {label}
                </label>
              ))}
            </div>

            <label>
              Breaking badge label
              <input
                id="edit-breaking"
                value={draft.breaking.label}
                maxLength={32}
                onChange={(e) => change("breaking", { ...draft.breaking, label: e.target.value })}
              />
            </label>
            <label>
              Custom urgent breaking text
              <input
                value={draft.breaking.text}
                maxLength={200}
                placeholder="Leave blank to show latest story automatically"
                onChange={(e) => change("breaking", { ...draft.breaking, text: e.target.value })}
              />
            </label>
            <label>
              Custom breaking link (optional)
              <input
                value={draft.breaking.href}
                maxLength={300}
                placeholder="https://... or /story/..."
                onChange={(e) => change("breaking", { ...draft.breaking, href: e.target.value })}
              />
            </label>
          </details>

          <details>
            <summary>Navigation Menu</summary>
            {draft.menu.map(({ href, label }, index) => (
              <div className="layout-row" key={href}>
                <label>
                  {destinations[href] || "Custom link"} <small>{href}</small>
                  <input
                    id={"edit-menu-" + href}
                    value={label}
                    maxLength={96}
                    onChange={(e) =>
                      change(
                        "menu",
                        draft.menu.map((item) => (item.href === href ? { href, label: e.target.value } : item)),
                      )
                    }
                  />
                </label>
                <div className="layout-actions">
                  <MoveButtons name={label} index={index} length={draft.menu.length} move={(by) => move("menu", index, by)} />
                  <button
                    type="button"
                    aria-label={"Remove " + label}
                    disabled={draft.menu.length === 1}
                    onClick={() => change("menu", draft.menu.filter((item) => item.href !== href))}
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            ))}

            {available.length > 0 && (
              <div className="layout-row">
                <label>
                  Add desk or page
                  <select value={add} onChange={(e) => setAdd(e.target.value)}>
                    <option value="">Choose a page</option>
                    {available.map(([url, label]) => (
                      <option key={url} value={url}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  disabled={!available.some(([url]) => url === add)}
                  onClick={() => {
                    change("menu", [...draft.menu, { href: add, label: destinations[add] }]);
                    setAdd("");
                  }}
                >
                  Add page link
                </button>
              </div>
            )}

            <div className="layout-row">
              <label>
                Add external link (YouTube, WhatsApp, E-paper…)
                <input
                  value={customLabel}
                  maxLength={96}
                  placeholder="Link label (e.g. ई-पेपर)"
                  onChange={(e) => setCustomLabel(e.target.value)}
                />
              </label>
              <input
                value={customHref}
                maxLength={300}
                placeholder="https://..."
                aria-label="External link URL"
                onChange={(e) => setCustomHref(e.target.value)}
              />
              <button
                type="button"
                disabled={!canAddCustomLink}
                onClick={() => {
                  change("menu", [...draft.menu, { href: customHref.trim(), label: customLabel.trim() }]);
                  setCustomLabel("");
                  setCustomHref("");
                }}
              >
                Add external link
              </button>
            </div>
          </details>

          <details>
            <summary>Homepage Content &amp; Layout</summary>
            {["lead", "updates", "picks", "popular"].map((key) => (
              <label key={key}>
                {headingLabels[key]}
                <input
                  id={"edit-" + key}
                  value={draft.headings[key]}
                  maxLength={96}
                  onChange={(e) => change("headings", { ...draft.headings, [key]: e.target.value })}
                />
              </label>
            ))}

            <div className="layout-row">
              <label>Section visibility &amp; order</label>
              {draft.sections.map(({ id, visible }, index) => (
                <div className="layout-row" key={id}>
                  <label className="layout-check">
                    <input
                      type="checkbox"
                      checked={visible}
                      disabled={visible && draft.sections.filter((section) => section.visible).length === 1}
                      onChange={() =>
                        change(
                          "sections",
                          draft.sections.map((section) => (section.id === id ? { id, visible: !visible } : section)),
                        )
                      }
                    />
                    {sectionLabels[id]}
                  </label>
                  <div className="layout-actions">
                    <MoveButtons name={sectionLabels[id]} index={index} length={draft.sections.length} move={(by) => move("sections", index, by)} />
                  </div>
                </div>
              ))}
            </div>

            <label>
              Pin main Lead story
              <select
                value={draft.pinnedLeadSlug || ""}
                onChange={(e) => change("pinnedLeadSlug", e.target.value)}
              >
                <option value="">Auto (featured or newest story)</option>
                {stories.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.title}
                  </option>
                ))}
              </select>
              <small>Takes effect on the site after clicking Publish layout.</small>
            </label>

            <label>
              Lead carousel slides
              <select
                value={draft.counts.leadSlides}
                onChange={(e) => change("counts", { ...draft.counts, leadSlides: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "slide" : "slides"}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Latest updates shown
              <select
                value={draft.counts.updates}
                onChange={(e) => change("counts", { ...draft.counts, updates: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "item" : "items"}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Editor’s picks per load
              <select
                value={draft.counts.picks}
                onChange={(e) => change("counts", { ...draft.counts, picks: Number(e.target.value) })}
              >
                {[3, 6, 9].map((n) => (
                  <option key={n} value={n}>
                    {n} stories
                  </option>
                ))}
              </select>
            </label>

            <div className="layout-row">
              <label>Extra desk sections on homepage (up to 2)</label>
              {(draft.showcaseDesks || []).map((deskId) => (
                <div className="layout-actions" key={deskId}>
                  <span style={{ flex: 1 }}>{desks[deskId]}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${desks[deskId]}`}
                    onClick={() =>
                      change(
                        "showcaseDesks",
                        (draft.showcaseDesks || []).filter((id) => id !== deskId),
                      )
                    }
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
              {(draft.showcaseDesks || []).length < 2 && availableDesks.length > 0 && (
                <>
                  <select value={addDesk} onChange={(e) => setAddDesk(e.target.value)}>
                    <option value="">Choose a category desk</option>
                    {availableDesks.map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!availableDesks.some(([id]) => id === addDesk)}
                    onClick={() => {
                      change("showcaseDesks", [...(draft.showcaseDesks || []), addDesk]);
                      setAddDesk("");
                    }}
                  >
                    Add desk section
                  </button>
                </>
              )}
            </div>
          </details>

          <details>
            <summary>Footer &amp; Social Links</summary>
            <label>
              Footer tagline
              <input
                id="edit-footer-tagline"
                value={draft.footer.tagline}
                maxLength={160}
                onChange={(e) => change("footer", { ...draft.footer, tagline: e.target.value })}
              />
            </label>
            <label>
              Copyright line (optional)
              <input
                value={draft.footer.copyright || ""}
                maxLength={120}
                placeholder="© 2026 इंडिया टुडे एमपी"
                onChange={(e) => change("footer", { ...draft.footer, copyright: e.target.value })}
              />
            </label>
            <label className="layout-check">
              <input
                type="checkbox"
                checked={draft.footer.showRss !== false}
                onChange={() => change("footer", { ...draft.footer, showRss: !draft.footer.showRss })}
              />
              Show RSS feed link in footer
            </label>
            {[
              ["whatsapp", "WhatsApp Channel URL"],
              ["youtube", "YouTube Channel URL"],
              ["instagram", "Instagram URL"],
              ["facebook", "Facebook Page URL"],
            ].map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  value={draft.footer.social?.[key] || ""}
                  maxLength={300}
                  placeholder="https://..."
                  onChange={(e) =>
                    change("footer", {
                      ...draft.footer,
                      social: { ...draft.footer.social, [key]: e.target.value },
                    })
                  }
                />
              </label>
            ))}
          </details>
        </fieldset>

        <div className={"layout-preview-stage " + device}>
          <iframe
            ref={frame}
            src="/layout-preview"
            title="Live homepage preview"
            onLoad={() => frame.current?.contentWindow?.postMessage({ type: "layout-draft", layout: draft }, location.origin)}
          />
        </div>
      </div>
    </>
  );
}
