"use client";

import { useEffect, useRef, useState } from "react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Link2,
  Quote,
  Strikethrough,
  Underline,
} from "lucide-react";
import { COLOR_SWATCHES, STORY_FONTS, cleanFont } from "@/lib/story-fonts";

export function BodyBubbleBar({ editor, setAlignment, isAligned }) {
  const interactingRef = useRef(false);
  if (!editor) return null;

  const activeFont = cleanFont(editor.getAttributes("textStyle")?.fontFamily);
  const activeColor = editor.getAttributes("textStyle")?.color || "#171b21";
  const currentStyle = editor.isActive("heading", { level: 2 })
    ? "2"
    : editor.isActive("heading", { level: 3 })
      ? "3"
      : "0";

  return (
    <BubbleMenu
      editor={editor}
      updateDelay={350}
      options={{ placement: "top", offset: 8 }}
      shouldShow={({ editor: ed, state }) => {
        if (interactingRef.current) return true;
        return !state.selection.empty && !ed.isActive("image") && !ed.isActive("video");
      }}
    >
      <div
        className="bubble-toolbar"
        role="toolbar"
        aria-label="Selection formatting"
        onPointerEnter={() => {
          interactingRef.current = true;
        }}
        onPointerLeave={() => {
          interactingRef.current = false;
        }}
        onFocusCapture={() => {
          interactingRef.current = true;
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            interactingRef.current = false;
          }
        }}
      >
        <select
          aria-label="Text style"
          value={currentStyle}
          onChange={(e) => {
            const n = Number(e.target.value);
            n
              ? editor.chain().focus().setHeading({ level: n }).run()
              : editor.chain().focus().setParagraph().run();
          }}
        >
          <option value="0">Normal</option>
          <option value="2">Heading 2</option>
          <option value="3">Heading 3</option>
        </select>

        <select
          aria-label="Selection font"
          value={activeFont}
          onChange={(e) => {
            const f = e.target.value;
            if (!f) editor.chain().focus().unsetFontFamily().run();
            else editor.chain().focus().setFontFamily(f).run();
          }}
        >
          <option value="">Default font</option>
          {STORY_FONTS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <div className="bubble-colors" role="group" aria-label="Text color">
          {COLOR_SWATCHES.map(([hex, label]) => (
            <button
              key={hex}
              type="button"
              className={"color-dot" + (activeColor.toLowerCase() === hex ? " active" : "")}
              style={{ background: hex }}
              title={label}
              aria-label={label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor.chain().focus().setColor(hex).run()}
            />
          ))}
          <input
            aria-label="Custom color"
            type="color"
            value={/^#[a-f\d]{6}$/i.test(activeColor) ? activeColor : "#171b21"}
            onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
          />
        </div>

        <span className="bubble-sep" aria-hidden="true" />

        {[
          ["Bold", Bold, () => editor.chain().focus().toggleBold().run(), editor.isActive("bold")],
          ["Italic", Italic, () => editor.chain().focus().toggleItalic().run(), editor.isActive("italic")],
          ["Underline", Underline, () => editor.chain().focus().toggleUnderline().run(), editor.isActive("underline")],
          ["Strikethrough", Strikethrough, () => editor.chain().focus().toggleStrike().run(), editor.isActive("strike")],
          ["Quote", Quote, () => editor.chain().focus().toggleBlockquote().run(), editor.isActive("blockquote")],
          [
            "Link",
            Link2,
            () => {
              const href = window.prompt("Link URL (https://…)");
              if (href && /^https?:\/\//i.test(href)) editor.chain().focus().setLink({ href }).run();
            },
            editor.isActive("link"),
          ],
          ["Align left", AlignLeft, () => setAlignment("left"), isAligned("left")],
          ["Align center", AlignCenter, () => setAlignment("center"), isAligned("center")],
          ["Align right", AlignRight, () => setAlignment("right"), isAligned("right")],
          ["Justify", AlignJustify, () => setAlignment("justify"), isAligned("justify")],
        ].map(([label, Icon, run, active]) => (
          <button
            key={label}
            type="button"
            className={active ? "active" : undefined}
            title={label}
            aria-label={label}
            aria-pressed={active || undefined}
            onMouseDown={(e) => e.preventDefault()}
            onClick={run}
          >
            <Icon size={14} />
          </button>
        ))}
      </div>
    </BubbleMenu>
  );
}

export function FieldBubbleBar({
  targetRef,
  fieldLabel,
  font,
  color,
  bold,
  italic,
  allowBold = false,
  onChange,
  onReset,
}) {
  const [visible, setVisible] = useState(false);
  const barRef = useRef(null);
  const timerRef = useRef(null);
  const pointerOverRef = useRef(false);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    function hasSelection() {
      return el.selectionStart !== el.selectionEnd;
    }

    function scheduleShow(delay = 450) {
      clearTimeout(timerRef.current);
      if (!hasSelection()) {
        setVisible(false);
        return;
      }
      timerRef.current = setTimeout(() => {
        if (hasSelection()) setVisible(true);
      }, delay);
    }

    function onSelectOrKey() {
      if (!hasSelection()) {
        clearTimeout(timerRef.current);
        setVisible(false);
        return;
      }
      scheduleShow(450);
    }

    function onMouseMove() {
      if (hasSelection()) {
        pointerOverRef.current = true;
        scheduleShow(220);
      }
    }

    function onMouseLeave() {
      pointerOverRef.current = false;
    }

    function onDocDown(e) {
      if (el.contains(e.target) || barRef.current?.contains(e.target)) return;
      clearTimeout(timerRef.current);
      setVisible(false);
    }

    el.addEventListener("select", onSelectOrKey);
    el.addEventListener("mouseup", onSelectOrKey);
    el.addEventListener("keyup", onSelectOrKey);
    el.addEventListener("mousemove", onMouseMove);
    el.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mousedown", onDocDown);
    return () => {
      clearTimeout(timerRef.current);
      el.removeEventListener("select", onSelectOrKey);
      el.removeEventListener("mouseup", onSelectOrKey);
      el.removeEventListener("keyup", onSelectOrKey);
      el.removeEventListener("mousemove", onMouseMove);
      el.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mousedown", onDocDown);
    };
  }, [targetRef]);

  if (!visible) return null;

  return (
    <div ref={barRef} className="bubble-toolbar field-bubble" role="toolbar" aria-label={`${fieldLabel} style`}>
      <span className="bubble-tag">{fieldLabel}</span>
      <select
        aria-label={`${fieldLabel} font`}
        value={cleanFont(font)}
        onChange={(e) => onChange("font", e.target.value)}
      >
        <option value="">Default font</option>
        {STORY_FONTS.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      <div className="bubble-colors" role="group" aria-label={`${fieldLabel} color`}>
        {COLOR_SWATCHES.map(([hex, label]) => (
          <button
            key={hex}
            type="button"
            className={"color-dot" + ((color || "").toLowerCase() === hex ? " active" : "")}
            style={{ background: hex }}
            title={label}
            aria-label={label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onChange("color", hex)}
          />
        ))}
        <input
          aria-label={`Custom ${fieldLabel} color`}
          type="color"
          value={/^#[a-f\d]{6}$/i.test(color || "") ? color : "#d31017"}
          onChange={(e) => onChange("color", e.target.value)}
        />
      </div>

      {allowBold && (
        <button
          type="button"
          className={bold ? "active" : undefined}
          title="Bold"
          aria-label="Bold"
          aria-pressed={bold || undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChange("bold", !bold)}
        >
          <Bold size={14} />
        </button>
      )}

      <button
        type="button"
        className={italic ? "active" : undefined}
        title="Italic"
        aria-label="Italic"
        aria-pressed={italic || undefined}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onChange("italic", !italic)}
      >
        <Italic size={14} />
      </button>

      <button
        type="button"
        className="bubble-reset"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onReset}
      >
        Reset
      </button>
    </div>
  );
}
