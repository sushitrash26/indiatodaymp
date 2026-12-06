"use client";

import { useEffect, useRef, useState } from "react";
import { NodeViewWrapper } from "@tiptap/react";

export default function ResizableImageView({ node, selected, updateAttributes }) {
  const { src, alt, align = "center", width } = node.attrs;
  const wrapRef = useRef(null);
  const dragRef = useRef(null);
  const [liveWidth, setLiveWidth] = useState(null);

  function startResize(dir, e) {
    e.preventDefault();
    e.stopPropagation();
    const wrap = wrapRef.current;
    const editorRoot = wrap?.closest(".tiptap");
    if (!wrap || !editorRoot) return;
    const style = getComputedStyle(editorRoot);
    const pad = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    const containerWidth = Math.max(200, editorRoot.clientWidth - pad);
    const startPx = wrap.getBoundingClientRect().width;
    dragRef.current = {
      dir,
      startX: e.clientX,
      startPx,
      containerWidth,
      lastPct: Math.round((startPx / containerWidth) * 100),
    };
  }

  useEffect(() => {
    function onMove(e) {
      const d = dragRef.current;
      if (!d) return;
      const rawDx = e.clientX - d.startX;
      const signedDx = d.dir.includes("w") ? -rawDx : rawDx;
      const multiplier = align === "center" ? 2 : 1;
      const nextPx = Math.max(80, Math.min(d.containerWidth, d.startPx + signedDx * multiplier));
      const pct = Math.max(15, Math.min(100, Math.round((nextPx / d.containerWidth) * 100)));
      d.lastPct = pct;
      setLiveWidth(`${pct}%`);
    }

    function onUp() {
      const d = dragRef.current;
      if (!d) return;
      dragRef.current = null;
      const next = { width: `${d.lastPct}%` };
      if (align === "justify" && d.lastPct < 100) next.align = "center";
      updateAttributes(next);
      setLiveWidth(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [align, updateAttributes]);

  const appliedWidth = liveWidth || width || (align === "justify" ? "100%" : undefined);

  return (
    <NodeViewWrapper
      as="span"
      ref={wrapRef}
      className={"resizable-image-wrap" + (selected ? " is-selected" : "")}
      data-align={align}
      style={appliedWidth ? { width: appliedWidth } : undefined}
    >
      <img src={src} alt={alt || ""} data-drag-handle="" draggable={true} />
      {["nw", "ne", "sw", "se"].map((dir) => (
        <span
          key={dir}
          role="presentation"
          className={`img-resize-handle ${dir}`}
          draggable={false}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => startResize(dir, e)}
          title="Drag to resize"
        />
      ))}
      {liveWidth && <span className="img-size-badge">{liveWidth}</span>}
    </NodeViewWrapper>
  );
}
