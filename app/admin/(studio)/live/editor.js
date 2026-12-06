"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowDown, X } from "lucide-react";
import { destinations, validLayout } from "@/lib/layout-options";
import { publishLayout } from "./actions";

const headingLabels = { name: "Publication name", tagline: "Tagline", lead: "Lead stories", updates: "Latest updates", picks: "Editor’s picks", popular: "Most read" };
const sectionLabels = { front: "Lead stories and updates", picks: "Editor’s picks", popular: "Most read" };

function MoveButtons({ name, index, length, move }) {
  return <>
    <button type="button" aria-label={"Move " + name + " up"} disabled={index === 0} onClick={() => move(-1)}><ArrowUp size={15} /></button>
    <button type="button" aria-label={"Move " + name + " down"} disabled={index === length - 1} onClick={() => move(1)}><ArrowDown size={15} /></button>
  </>;
}

export default function Editor({ initial, version }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [revision, setRevision] = useState(version);
  const [status, setStatus] = useState("");
  const [commitUrl, setCommitUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [add, setAdd] = useState("");
  const frame = useRef(null);
  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
  const available = Object.entries(destinations).filter(([url]) => !draft.menu.some(item => item.href === url));

  useEffect(() => {
    function receive(event) {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "layout-ready") setReady(true);
      if (event.data?.type === "layout-select" && typeof event.data.field === "string") {
        const input = document.getElementById("edit-" + event.data.field);
        if (!input) return;
        input.closest("details").open = true;
        input.focus();
        input.select();
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);
  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage({ type: "layout-draft", layout: draft }, location.origin);
  }, [ready, draft]);

  function change(key, value) {
    setDraft(previous => ({ ...previous, [key]: value }));
    setStatus("");
    setCommitUrl("");
  }
  function move(key, index, by) {
    const next = [...draft[key]];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    change(key, next);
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
      if (result.error) { setStatus(result.error); return; }
      setRevision(result.version);
      setSaved(draft);
      setStatus(formatSyncStatus(result.sync));
      setCommitUrl(result.sync?.github?.commitUrl || "");
    } catch {
      setStatus("Could not publish. Your changes are still here.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="workspace-head"><h1>Live layout</h1>
      <div className="layout-actions">
        <button disabled={!dirty || busy} onClick={() => { setDraft(saved); setStatus(""); setCommitUrl(""); }}>Discard changes</button>
        <button className="action" disabled={busy || !dirty || !validLayout(draft)} onClick={publish}>{busy ? "Publishing…" : "Publish layout"}</button>
      </div>
    </div>
    <p role="status" className="notice">{status || (dirty ? "Unpublished changes" : "Click a heading or menu link in the preview to edit it.")}{commitUrl && <> <a href={commitUrl} target="_blank" rel="noopener noreferrer">View commit ↗</a></>}</p>
    <div className="layout-workbench">
      <fieldset disabled={busy} className="layout-controls" aria-label="Layout controls">
        <details open><summary>Headings</summary>
          {Object.entries(headingLabels).map(([key, label]) => <label key={key}>{label}
            <input id={"edit-" + key} value={draft.headings[key]} maxLength={96}
              onChange={e => change("headings", { ...draft.headings, [key]: e.target.value })} />
          </label>)}
        </details>
        <details><summary>Navigation menu</summary>
          {draft.menu.map(({ href, label }, index) => <div className="layout-row" key={href}>
            <label>{destinations[href]} <small>{href}</small>
              <input id={"edit-menu-" + href} value={label} maxLength={96} onChange={e =>
                change("menu", draft.menu.map(item => item.href === href ? { href, label: e.target.value } : item))} />
            </label>
            <div className="layout-actions">
              <MoveButtons name={label} index={index} length={draft.menu.length} move={by => move("menu", index, by)} />
              <button aria-label={"Remove " + label} disabled={draft.menu.length === 1} onClick={() =>
                change("menu", draft.menu.filter(item => item.href !== href))}><X size={15} /></button>
            </div>
          </div>)}
          {available.length > 0 && <label>Add a menu link
            <select value={add} onChange={e => setAdd(e.target.value)}>
              <option value="">Choose a page</option>
              {available.map(([url, label]) => <option key={url} value={url}>{label}</option>)}
            </select>
            <button disabled={!available.some(([url]) => url === add)} onClick={() => {
              change("menu", [...draft.menu, { href: add, label: destinations[add] }]); setAdd("");
            }}>Add link</button>
          </label>}
        </details>
        <details><summary>Homepage layout</summary>
          {draft.sections.map(({ id, visible }, index) => <div className="layout-row" key={id}>
            <label className="layout-check"><input type="checkbox" checked={visible}
              disabled={visible && draft.sections.filter(section => section.visible).length === 1}
              onChange={() => change("sections", draft.sections.map(section => section.id === id ? { id, visible: !visible } : section))} />
              {sectionLabels[id]}</label>
            <div className="layout-actions"><MoveButtons name={sectionLabels[id]} index={index} length={draft.sections.length} move={by => move("sections", index, by)} /></div>
          </div>)}
        </details>
      </fieldset>
      <iframe ref={frame} src="/layout-preview" title="Live homepage preview"
        onLoad={() => frame.current?.contentWindow?.postMessage({ type: "layout-draft", layout: draft }, location.origin)} />
    </div>
  </>;
}
