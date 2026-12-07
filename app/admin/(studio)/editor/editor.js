"use client";
import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent, ReactNodeViewRenderer } from "@tiptap/react";
import { Extension, Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TextStyle, Color, FontFamily } from "@tiptap/extension-text-style";
import { desks } from "@/app/news";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  ImagePlus,
  Video,
  Undo2,
  Redo2,
  Link2,
  Columns2,
  Eye,
  PencilLine,
  Monitor,
  Smartphone,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Crop,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import ImageCropper from "./image-cropper";
import ResizableImageView from "./resizable-image";
import DeleteStoryButton from "../delete-button";
import { compressImageFile, formatBytes } from "./compress-image";
import { BodyBubbleBar, FieldBubbleBar } from "./selection-toolbar";
import { STORY_FONTS, buildTextStyle, cleanFont } from "@/lib/story-fonts";

const StoryImage = Image.extend({
  draggable: true,
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: "center",
        parseHTML: (element) => element.getAttribute("data-align") || "center",
        renderHTML: (attributes) =>
          attributes.align && attributes.align !== "center"
            ? { "data-align": attributes.align }
            : {},
      },
      width: {
        default: null,
        parseHTML: (element) =>
          element.style.width || element.getAttribute("width") || null,
        renderHTML: (attributes) =>
          attributes.width ? { style: `width: ${attributes.width}` } : {},
      },
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView);
  },
});

const TextAlign = Extension.create({
  name: "textAlign",
  addGlobalAttributes() {
    return [
      {
        types: ["heading", "paragraph", "blockquote"],
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element) => element.style.textAlign || null,
            renderHTML: (attributes) =>
              attributes.textAlign
                ? { style: `text-align: ${attributes.textAlign}` }
                : {},
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setTextAlign:
        (alignment) =>
        ({ commands }) =>
          ["paragraph", "heading", "blockquote"]
            .map((type) =>
              commands.updateAttributes(type, { textAlign: alignment }),
            )
            .some(Boolean),
    };
  },
});

const ACCEPTED_IMAGES = new Set(["image/jpeg", "image/png", "image/webp"]);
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
    [preview, setPreview] = useState(false),
    [html, setHtml] = useState(initial?.html || "<p></p>"),
    [viewMode, setViewMode] = useState("split"),
    [previewTab, setPreviewTab] = useState("article"),
    [previewDevice, setPreviewDevice] = useState("desktop"),
    [previewReady, setPreviewReady] = useState(false),
    [cropTask, setCropTask] = useState(null),
    [coverDragOver, setCoverDragOver] = useState(false),
    [bodyDragOver, setBodyDragOver] = useState(false),
    [, setSelectionTick] = useState(0);
  const gate = useRef(false),
    coverInput = useRef(null),
    inlineImage = useRef(null),
    videoInput = useRef(null),
    previewFrame = useRef(null),
    titleRef = useRef(null),
    summaryRef = useRef(null),
    deskRef = useRef(null),
    authorRef = useRef(null),
    altRef = useRef(null),
    dropImageHandler = useRef(null);

  dropImageHandler.current = (file, kind, insertPos = null) => {
    if (!file) return;
    if (!ACCEPTED_IMAGES.has(file.type)) {
      setNotice("Choose JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > 32 * 1024 * 1024) {
      setNotice("Choose a file smaller than 32 MB.");
      return;
    }
    setNotice("");
    setCropTask({ kind, source: { file, name: file.name }, insertPos });
  };

  const editor = useEditor({
    extensions: [StarterKit, StoryImage, Movie, TextStyle, Color, FontFamily, TextAlign],
    content: initial?.html || "<p></p>",
    immediatelyRender: false,
    onUpdate({ editor: instance }) {
      setHtml(instance.getHTML());
      setSelectionTick((n) => n + 1);
    },
    onSelectionUpdate() {
      setSelectionTick((n) => n + 1);
    },
    editorProps: {
      attributes: {
        "aria-label": "Story body",
        role: "textbox",
        "aria-multiline": "true",
      },
      handleDrop(view, event, _slice, moved) {
        setBodyDragOver(false);
        if (moved) return false;
        const files = Array.from(event.dataTransfer?.files || []);
        const imageFile = files.find((f) => ACCEPTED_IMAGES.has(f.type));
        if (!imageFile) return false;
        event.preventDefault();
        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
        dropImageHandler.current?.(imageFile, "image", coords?.pos ?? null);
        return true;
      },
      handlePaste(_view, event) {
        const files = Array.from(event.clipboardData?.files || []);
        const imageFile = files.find((f) => ACCEPTED_IMAGES.has(f.type));
        if (!imageFile) return false;
        event.preventDefault();
        dropImageHandler.current?.(imageFile, "image", null);
        return true;
      },
    },
  });
  useEffect(() => {
    function receive(event) {
      if (
        event.origin !== location.origin ||
        event.source !== previewFrame.current?.contentWindow
      )
        return;
      if (event.data?.type === "story-preview-ready") {
        setPreviewReady(true);
        return;
      }
      if (event.data?.type === "story-select") {
        const field = event.data.field;
        setViewMode((current) => (current === "preview" ? "split" : current));
        requestAnimationFrame(() => {
          if (field === "html") {
            setPreview(false);
            editor?.chain().focus().run();
            return;
          }
          const map = {
            title: titleRef.current,
            summary: summaryRef.current,
            desk: deskRef.current,
            author: authorRef.current,
            alt: altRef.current,
            cover: altRef.current,
          };
          const el = map[field];
          if (!el) return;
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus();
        });
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [editor]);
  useEffect(() => {
    if (!previewReady || viewMode === "edit") return;
    previewFrame.current?.contentWindow?.postMessage(
      {
        type: "story-draft",
        story: { ...post, html },
        tab: previewTab,
      },
      location.origin,
    );
  }, [previewReady, viewMode, post, html, previewTab]);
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
  function upload(file, kind, options = {}) {
    if (!file) return;
    return work(async () => {
      if (file.size > 32 * 1024 * 1024)
        throw Error("Choose a file smaller than 32 MB.");
      const payload =
        kind === "video"
          ? file
          : options.alreadyCompressed
            ? file
            : await compressImageFile(file);
      const response = await fetch("/api/media", {
        method: "POST",
        body: payload,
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
      else if (options.replaceSelected && editor?.isActive("image")) {
        editor.chain().focus().updateAttributes("image", { src: result.url }).run();
      } else {
        const mediaNode =
          kind === "video"
            ? { type: "video", attrs: { src: result.url } }
            : {
                type: "image",
                attrs: {
                  src: result.url,
                  alt: payload.name.replace(/\.[^.]+$/, ""),
                  align: "center",
                },
              };
        const pos =
          typeof options.insertPos === "number"
            ? options.insertPos
            : editor.state.selection.to;
        editor
          .chain()
          .focus()
          .insertContentAt(pos, [mediaNode, { type: "paragraph" }])
          .run();
      }
      setNotice(
        kind === "video"
          ? "Video added. Save your changes."
          : `Image compressed (${formatBytes(payload.size)}) and added. Save your changes.`,
      );
    });
  }
  const isImageSelected = Boolean(editor?.isActive("image"));
  const selectedImageAttrs = isImageSelected ? editor.getAttributes("image") : null;
  function setAlignment(align) {
    if (!editor) return;
    if (editor.isActive("image")) {
      const attrs = align === "justify" ? { align, width: null } : { align };
      editor.chain().focus().updateAttributes("image", attrs).run();
    } else {
      editor.chain().focus().setTextAlign(align).run();
    }
  }
  function isAligned(align) {
    if (!editor) return false;
    if (editor.isActive("image")) {
      return (editor.getAttributes("image").align || "center") === align;
    }
    return ["paragraph", "heading", "blockquote"].some((type) =>
      editor.isActive(type, { textAlign: align }),
    );
  }
  const tools = [
    ["Bold", Bold, () => editor.chain().focus().toggleBold().run(), Boolean(editor?.isActive("bold"))],
    ["Italic", Italic, () => editor.chain().focus().toggleItalic().run(), Boolean(editor?.isActive("italic"))],
    ["Underline", Underline, () => editor.chain().focus().toggleUnderline().run(), Boolean(editor?.isActive("underline"))],
    ["Strikethrough", Strikethrough, () => editor.chain().focus().toggleStrike().run(), Boolean(editor?.isActive("strike"))],
    ["Bullets", List, () => editor.chain().focus().toggleBulletList().run(), Boolean(editor?.isActive("bulletList"))],
    [
      "Numbered list",
      ListOrdered,
      () => editor.chain().focus().toggleOrderedList().run(),
      Boolean(editor?.isActive("orderedList")),
    ],
    ["Quote", Quote, () => editor.chain().focus().toggleBlockquote().run(), Boolean(editor?.isActive("blockquote"))],
    ["Align left", AlignLeft, () => setAlignment("left"), isAligned("left")],
    ["Align center", AlignCenter, () => setAlignment("center"), isAligned("center")],
    ["Align right", AlignRight, () => setAlignment("right"), isAligned("right")],
    ["Justify", AlignJustify, () => setAlignment("justify"), isAligned("justify")],
    [
      "Link",
      Link2,
      () => {
        const href = window.prompt("Link URL (https://…)");
        if (href && /^https?:\/\//i.test(href))
          editor.chain().focus().setLink({ href }).run();
      },
      false,
    ],
    ["Insert image", ImagePlus, () => inlineImage.current.click(), false],
    ["Insert video", Video, () => videoInput.current.click(), false],
    ["Undo", Undo2, () => editor.chain().focus().undo().run(), false],
    ["Redo", Redo2, () => editor.chain().focus().redo().run(), false],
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
          <div className="view-switch" role="group" aria-label="Workspace view">
            {[
              ["split", "Split", Columns2],
              ["edit", "Write", PencilLine],
              ["preview", "Preview", Eye],
            ].map(([mode, label, Icon]) => (
              <button
                key={mode}
                type="button"
                className={viewMode === mode ? "selected" : ""}
                onClick={() => setViewMode(mode)}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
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
          {post.slug && (
            <DeleteStoryButton
              slug={post.slug}
              title={post.title}
              disabled={busy}
              redirectTo="/admin"
              onError={setNotice}
            />
          )}
        </div>
      </div>
      <div role="status" className="notice">
        {notice}{" "}
        {post.status === "published" && (
          <Link href={"/story/" + post.slug}>View story ↗</Link>
        )}
      </div>
      <div className={"editor-workbench " + viewMode}>
        {viewMode !== "preview" && (
          <div className="edit-grid">
            <section className="editor-sheet">
              <div className="field-wrap headline-field">
                <label>
                  Headline
                  <textarea
                    ref={titleRef}
                    rows="2"
                    value={post.title}
                    style={buildTextStyle({
                      font: post.titleFont,
                      color: post.titleColor,
                      italic: post.titleItalic,
                    })}
                    onChange={(e) => update("title", e.target.value)}
                    maxLength={240}
                  />
                </label>
                <FieldBubbleBar
                  targetRef={titleRef}
                  fieldLabel="Headline"
                  font={post.titleFont}
                  color={post.titleColor}
                  italic={post.titleItalic}
                  onChange={(prop, val) =>
                    update(
                      prop === "font" ? "titleFont" : prop === "color" ? "titleColor" : "titleItalic",
                      val,
                    )
                  }
                  onReset={() => {
                    update("titleFont", "");
                    update("titleColor", "");
                    update("titleItalic", false);
                  }}
                />
              </div>
              <div className="field-wrap">
                <label>
                  Summary
                  <textarea
                    ref={summaryRef}
                    rows="3"
                    value={post.summary}
                    style={buildTextStyle({
                      font: post.summaryFont,
                      color: post.summaryColor,
                      bold: post.summaryBold,
                      italic: post.summaryItalic,
                    })}
                    onChange={(e) => update("summary", e.target.value)}
                  />
                </label>
                <FieldBubbleBar
                  targetRef={summaryRef}
                  fieldLabel="Summary"
                  font={post.summaryFont}
                  color={post.summaryColor}
                  bold={post.summaryBold}
                  italic={post.summaryItalic}
                  allowBold
                  onChange={(prop, val) =>
                    update(
                      prop === "font"
                        ? "summaryFont"
                        : prop === "color"
                          ? "summaryColor"
                          : prop === "bold"
                            ? "summaryBold"
                            : "summaryItalic",
                      val,
                    )
                  }
                  onReset={() => {
                    update("summaryFont", "");
                    update("summaryColor", "");
                    update("summaryBold", false);
                    update("summaryItalic", false);
                  }}
                />
              </div>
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
                  value={cleanFont(editor?.getAttributes("textStyle")?.fontFamily)}
                  onChange={(e) => {
                    const font = e.target.value;
                    if (font === "unset") editor.chain().focus().unsetFontFamily().run();
                    else editor.chain().focus().setFontFamily(font).run();
                  }}
                >
                  <option disabled value="">
                    Font
                  </option>
                  <option value="unset">Default (Hind)</option>
                  {STORY_FONTS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Text color"
                  type="color"
                  onChange={(e) =>
                    editor.chain().focus().setColor(e.target.value).run()
                  }
                />
                {tools.map(([label, Icon, run, active]) => (
                  <button
                    key={label}
                    type="button"
                    className={active ? "active" : undefined}
                    disabled={!editor || busy}
                    title={label}
                    aria-label={label}
                    aria-pressed={active || undefined}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={run}
                  >
                    <Icon size={16} />
                  </button>
                ))}
              </div>
              {isImageSelected && (
                <div className="image-bar" role="toolbar" aria-label="Selected image tools">
                  <span>Image:</span>
                  {[
                    ["left", "Left", AlignLeft],
                    ["center", "Center", AlignCenter],
                    ["right", "Right", AlignRight],
                    ["justify", "Justify", AlignJustify],
                  ].map(([align, label, Icon]) => (
                    <button
                      key={align}
                      type="button"
                      className={(selectedImageAttrs?.align || "center") === align ? "active" : undefined}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setAlignment(align)}
                      title={`Align image ${label.toLowerCase()}`}
                    >
                      <Icon size={14} /> {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={busy}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() =>
                      setCropTask({
                        kind: "image",
                        source: {
                          url: selectedImageAttrs?.src,
                          name: selectedImageAttrs?.alt || "story-image",
                        },
                        replaceSelected: true,
                      })
                    }
                  >
                    <Crop size={14} /> Crop
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const nextAlt = window.prompt(
                        "Image description (alt text)",
                        selectedImageAttrs?.alt || "",
                      );
                      if (nextAlt !== null) {
                        editor.chain().focus().updateAttributes("image", { alt: nextAlt }).run();
                      }
                    }}
                  >
                    Alt
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => editor.chain().focus().deleteSelection().run()}
                    title="Remove image"
                    aria-label="Remove image"
                  >
                    <Trash2 size={14} />
                  </button>
                  <span className="image-bar-sep">Size:</span>
                  {["25%", "50%", "75%", "100%"].map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={selectedImageAttrs?.width === size ? "active" : undefined}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() =>
                        editor
                          .chain()
                          .focus()
                          .updateAttributes("image", {
                            width: size,
                            ...(size !== "100%" && selectedImageAttrs?.align === "justify"
                              ? { align: "center" }
                              : {}),
                          })
                          .run()
                      }
                    >
                      {size}
                    </button>
                  ))}
                  <small>Drag corners to resize · Drag image to move</small>
                </div>
              )}
              <div
                className={"edit-body-drop" + (bodyDragOver ? " dragging" : "")}
                onDragOver={(e) => {
                  if (e.dataTransfer?.types?.includes("Files")) {
                    e.preventDefault();
                    setBodyDragOver(true);
                  }
                }}
                onDragLeave={() => setBodyDragOver(false)}
                onDrop={() => setBodyDragOver(false)}
              >
                <BodyBubbleBar editor={editor} setAlignment={setAlignment} isAligned={isAligned} />
                <EditorContent className="prose edit-body" editor={editor} />
              </div>
            </>
          )}
        </section>
        <aside className="settings">
          <h2>Story settings</h2>
          <label>
            Desk
            <select
              ref={deskRef}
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
                ref={k === "author" ? authorRef : undefined}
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
          <div
            className={"cover-dropzone" + (coverDragOver ? " dragging" : "")}
            onDragOver={(e) => {
              if (e.dataTransfer?.types?.includes("Files")) {
                e.preventDefault();
                setCoverDragOver(true);
              }
            }}
            onDragLeave={() => setCoverDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setCoverDragOver(false);
              const file = Array.from(e.dataTransfer?.files || []).find((f) =>
                ACCEPTED_IMAGES.has(f.type),
              );
              if (file) dropImageHandler.current?.(file, "cover");
            }}
          >
            {post.cover ? (
              <img src={post.cover} alt={post.alt || "Cover preview"} />
            ) : (
              <div className="drop-hint">
                <Upload size={18} />
                <span>Drag &amp; drop cover image here</span>
              </div>
            )}
            <div className="cover-actions">
              <button type="button" disabled={busy} onClick={() => coverInput.current.click()}>
                {post.cover ? "Replace cover" : "Upload cover"}
              </button>
              {post.cover && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    setCropTask({
                      kind: "cover",
                      source: { url: post.cover, name: post.alt || "cover" },
                    })
                  }
                >
                  <Crop size={14} /> Crop
                </button>
              )}
              {post.cover && (
                <button type="button" onClick={() => update("cover", "")}>
                  Remove
                </button>
              )}
            </div>
          </div>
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
                ref={k === "alt" ? altRef : undefined}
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
        )}
        {viewMode !== "edit" && (
          <section className="story-preview-pane" aria-label="Live story preview">
            <div className="story-preview-bar">
              <div className="view-switch" role="tablist" aria-label="Preview format">
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewTab === "article"}
                  className={previewTab === "article" ? "selected" : ""}
                  onClick={() => setPreviewTab("article")}
                >
                  Article page
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewTab === "cards"}
                  className={previewTab === "cards" ? "selected" : ""}
                  onClick={() => setPreviewTab("cards")}
                >
                  Front page &amp; cards
                </button>
              </div>
              <div className="view-switch" role="group" aria-label="Preview screen width">
                <button
                  type="button"
                  aria-label="Desktop preview"
                  className={previewDevice === "desktop" ? "selected" : ""}
                  onClick={() => setPreviewDevice("desktop")}
                >
                  <Monitor size={15} />
                </button>
                <button
                  type="button"
                  aria-label="Mobile preview"
                  className={previewDevice === "mobile" ? "selected" : ""}
                  onClick={() => setPreviewDevice("mobile")}
                >
                  <Smartphone size={15} />
                </button>
              </div>
            </div>
            <div className={"story-preview-stage " + previewDevice}>
              <iframe
                ref={previewFrame}
                src="/story-preview"
                title="Live story preview"
                onLoad={() => {
                  setPreviewReady(true);
                  previewFrame.current?.contentWindow?.postMessage(
                    {
                      type: "story-draft",
                      story: { ...post, html },
                      tab: previewTab,
                    },
                    location.origin,
                  );
                }}
              />
            </div>
          </section>
        )}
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
            const file = e.target.files[0];
            e.target.value = "";
            if (!file) return;
            if (kind === "video") upload(file, "video");
            else dropImageHandler.current?.(file, kind);
          }}
        />
      ))}
      {cropTask && (
        <ImageCropper
          source={cropTask.source}
          kind={cropTask.kind}
          onCancel={() => setCropTask(null)}
          onOriginal={async (file) => {
            const task = cropTask;
            setCropTask(null);
            await upload(file, task.kind, {
              insertPos: task.insertPos,
              replaceSelected: task.replaceSelected,
            });
          }}
          onApply={async (croppedFile) => {
            const task = cropTask;
            await upload(croppedFile, task.kind, {
              insertPos: task.insertPos,
              replaceSelected: task.replaceSelected,
              alreadyCompressed: true,
            });
            setCropTask(null);
          }}
        />
      )}
    </>
  );
}
