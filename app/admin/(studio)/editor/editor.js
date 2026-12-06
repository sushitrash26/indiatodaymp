"use client";
import { useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TextStyle, Color, FontFamily } from "@tiptap/extension-text-style";
import { desks } from "@/app/news";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  ImagePlus,
  Video,
  Undo2,
  Redo2,
  Link2,
} from "lucide-react";
import Link from "next/link";
const Movie = Node.create({
  name: "video",
  group: "block",
  atom: true,
  addAttributes() {
    return { src: { default: null } };
  },
  parseHTML() {
    return [{ tag: "video[src]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "video",
      { ...HTMLAttributes, controls: "controls", preload: "metadata" },
    ];
  },
});
export default function Editor({ initial }) {
  const [post, setPost] = useState(
    initial || {
      title: "",
      summary: "",
      desk: "india",
      topic: "",
      author: "इंडिया टुडे एमपी डेस्क",
      alt: "",
      credit: "",
      cover: "",
      featured: false,
    },
  );
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [preview, setPreview] = useState(false);
  const gate = useRef(false),
    coverInput = useRef(null),
    inlineImage = useRef(null),
    videoInput = useRef(null);
  const editor = useEditor({
    extensions: [StarterKit, Image, Movie, TextStyle, Color, FontFamily],
    content: initial?.html || "<p></p>",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": "Story body",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
  });
  function update(key, value) {
    setPost((p) => ({ ...p, [key]: value }));
    setNotice("");
  }
  async function work(fn) {
    if (gate.current) return;
    gate.current = true;
    setBusy(true);
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setNotice(e.message);
    } finally {
      gate.current = false;
      setBusy(false);
    }
  }
  function save(status) {
    work(async () => {
      const r = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...post, html: editor.getHTML(), status }),
      });
      if (r.status === 403)
        throw Error(
          "Session expired. Sign in again in another tab, then retry.",
        );
      const result = await r.json();
      if (!r.ok) throw Error(result.error || "Save failed.");
      setPost((p) => ({ ...p, ...result }));
      window.history.replaceState(null, "", "/admin/editor?id=" + result.slug);
      setNotice(status === "draft" ? "Draft saved." : "Story published.");
    });
  }
  function upload(file, kind) {
    if (!file) return;
    work(async () => {
      if (file.size > 32 * 1024 * 1024)
        throw Error("Choose a file smaller than 32 MB.");
      const response = await fetch("/api/media", {
        method: "POST",
        body: file,
      });
      if (response.status === 403)
        throw Error("Sign in again to upload media.");
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      if (
        (kind === "video" && !result.type.startsWith("video/")) ||
        (kind !== "video" && !result.type.startsWith("image/"))
      )
        throw Error("Select the matching media type.");
      if (kind === "cover") update("cover", result.url);
      else {
        const mediaNode =
          kind === "video"
            ? { type: "video", attrs: { src: result.url } }
            : {
                type: "image",
                attrs: {
                  src: result.url,
                  alt: file.name.replace(/\.[^.]+$/, ""),
                },
              };
        editor
          .chain()
          .focus()
          .insertContentAt(editor.state.selection.to, [
            mediaNode,
            { type: "paragraph" },
          ])
          .run();
      }
      setNotice("Media added. Save your changes.");
    });
  }
  const tools = [
    ["Bold", Bold, () => editor.chain().focus().toggleBold().run()],
    ["Italic", Italic, () => editor.chain().focus().toggleItalic().run()],
    ["Bullets", List, () => editor.chain().focus().toggleBulletList().run()],
    [
      "Numbered list",
      ListOrdered,
      () => editor.chain().focus().toggleOrderedList().run(),
    ],
    ["Quote", Quote, () => editor.chain().focus().toggleBlockquote().run()],
    [
      "Link",
      Link2,
      () => {
        const href = window.prompt("Link URL (https://…)");
        if (href && /^https?:\/\//i.test(href))
          editor.chain().focus().setLink({ href }).run();
      },
    ],
    ["Insert image", ImagePlus, () => inlineImage.current.click()],
    ["Insert video", Video, () => videoInput.current.click()],
    ["Undo", Undo2, () => editor.chain().focus().undo().run()],
    ["Redo", Redo2, () => editor.chain().focus().redo().run()],
  ];
  return (
    <>
      <div className="workspace-head">
        <div>
          <Link className="studio-label" href="/admin">
            STORY DESK / EDITOR
          </Link>
          <h1>{initial ? "Edit story" : "Write a story"}</h1>
        </div>
        <div className="save-actions">
          <button disabled={busy || !editor} onClick={() => save("draft")}>
            {post.status === "published" ? "Move to drafts" : "Save draft"}
          </button>
          <button
            className="action"
            disabled={busy || !editor}
            onClick={() => save("published")}
          >
            {busy
              ? "Working…"
              : post.status === "published"
                ? "Save changes"
                : "Publish story"}
          </button>
        </div>
      </div>
      <div role="status" className="notice">
        {notice}{" "}
        {post.status === "published" && (
          <Link href={"/story/" + post.slug}>View story ↗</Link>
        )}
      </div>
      <div className="edit-grid">
        <section className="editor-sheet">
          <label>
            Headline
            <textarea
              rows="2"
              value={post.title}
              onChange={(e) => update("title", e.target.value)}
              maxLength={240}
            />
          </label>
          <label>
            Summary
            <textarea
              rows="3"
              value={post.summary}
              onChange={(e) => update("summary", e.target.value)}
            />
          </label>
          <div className="body-label">
            <strong>Story body</strong>
            <button onClick={() => setPreview(!preview)}>
              {preview ? "Edit body" : "Preview body"}
            </button>
          </div>
          {preview && editor ? (
            <div
              className="prose"
              dangerouslySetInnerHTML={{ __html: editor.getHTML() }}
            />
          ) : (
            <>
              <div className="toolbar" aria-label="Formatting">
                <select
                  aria-label="Paragraph style"
                  defaultValue=""
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    n
                      ? editor.chain().focus().setHeading({ level: n }).run()
                      : editor.chain().focus().setParagraph().run();
                    e.target.value = "";
                  }}
                >
                  <option value="" disabled>
                    Style
                  </option>
                  <option value="0">Paragraph</option>
                  <option value="2">Heading 2</option>
                  <option value="3">Heading 3</option>
                </select>
                <select
                  aria-label="Font family"
                  defaultValue=""
                  onChange={(e) =>
                    editor.chain().focus().setFontFamily(e.target.value).run()
                  }
                >
                  <option disabled value="">
                    Font
                  </option>
                  {["Hind", "Tiro Devanagari Hindi", "Georgia", "Arial"].map(
                    (f) => (
                      <option key={f}>{f}</option>
                    ),
                  )}
                </select>
                <input
                  aria-label="Text color"
                  type="color"
                  onChange={(e) =>
                    editor.chain().focus().setColor(e.target.value).run()
                  }
                />
                {tools.map(([label, Icon, run]) => (
                  <button
                    key={label}
                    disabled={!editor || busy}
                    title={label}
                    aria-label={label}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={run}
                  >
                    <Icon size={16} />
                  </button>
                ))}
              </div>
              <EditorContent className="prose edit-body" editor={editor} />
            </>
          )}
        </section>
        <aside className="settings">
          <h2>Story settings</h2>
          <label>
            Desk
            <select
              value={post.desk}
              onChange={(e) => update("desk", e.target.value)}
            >
              {Object.entries(desks).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {[
            ["topic", "Topic"],
            ["author", "Byline"],
          ].map(([k, l]) => (
            <label key={k}>
              {l}
              <input
                value={post[k]}
                onChange={(e) => update(k, e.target.value)}
              />
            </label>
          ))}
          <label className="check">
            <input
              type="checkbox"
              checked={post.featured}
              onChange={(e) => update("featured", e.target.checked)}
            />
            Feature on front page
          </label>
          <h2>Cover photograph</h2>
          {post.cover && (
            <img src={post.cover} alt={post.alt || "Cover preview"} />
          )}
          <button disabled={busy} onClick={() => coverInput.current.click()}>
            {post.cover ? "Replace cover" : "Upload cover"}
          </button>
          {post.cover && (
            <button onClick={() => update("cover", "")}>Remove cover</button>
          )}
          <label>
            Cover framing
            <select
              value={post.frame || "center"}
              onChange={(e) => update("frame", e.target.value)}
            >
              <option value="center">Fill · center crop</option>
              <option value="top">Fill · preserve top</option>
              <option value="contain">Fit · show entire photograph</option>
            </select>
          </label>
          {["alt", "credit"].map((k) => (
            <label key={k}>
              {k === "alt" ? "Image description" : "Photo credit"}
              <input
                value={post[k] || ""}
                onChange={(e) => update(k, e.target.value)}
              />
            </label>
          ))}
          <small>
            JPEG, PNG, WebP · MP4, WebM
            <br />
            32 MB per file
          </small>
        </aside>
      </div>
      {[
        [coverInput, "cover", "image/jpeg,image/png,image/webp"],
        [inlineImage, "image", "image/jpeg,image/png,image/webp"],
        [videoInput, "video", "video/mp4,video/webm"],
      ].map(([ref, kind, accept]) => (
        <input
          type="file"
          key={kind}
          ref={ref}
          hidden
          accept={accept}
          aria-label={kind + " file"}
          onChange={(e) => {
            upload(e.target.files[0], kind);
            e.target.value = "";
          }}
        />
      ))}
    </>
  );
}
