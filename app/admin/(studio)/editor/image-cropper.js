"use client";

import { useEffect, useRef, useState } from "react";
import { Crop, RotateCcw, X } from "lucide-react";

const ASPECTS = [
  { id: "free", label: "Free", ratio: null },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
  { id: "2:1", label: "2:1", ratio: 2 },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "3:2", label: "3:2", ratio: 3 / 2 },
  { id: "1:1", label: "1:1", ratio: 1 },
];

const MIN_CROP = 0.08;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function fitAspectRect(aspectRatio, imgWidth, imgHeight) {
  if (!aspectRatio || !imgWidth || !imgHeight) {
    return { x: 0.05, y: 0.05, w: 0.9, h: 0.9 };
  }
  const imgRatio = imgWidth / imgHeight;
  let w = 0.9;
  let h = (w * imgRatio) / aspectRatio;
  if (h > 0.9) {
    h = 0.9;
    w = (h * aspectRatio) / imgRatio;
  }
  return {
    x: (1 - w) / 2,
    y: (1 - h) / 2,
    w,
    h,
  };
}

export default function ImageCropper({ source, kind, onCancel, onOriginal, onApply }) {
  const [imgUrl, setImgUrl] = useState("");
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [aspectId, setAspectId] = useState(kind === "cover" ? "16:9" : "free");
  const [crop, setCrop] = useState({ x: 0, y: 0, w: 1, h: 1 });
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  const stageRef = useRef(null);
  const imgRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    if (!source) return;
    if (source.file) {
      const url = URL.createObjectURL(source.file);
      setImgUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setImgUrl(source.url || "");
  }, [source]);

  const activeRatio = ASPECTS.find((a) => a.id === aspectId)?.ratio || null;

  function onImageLoad(e) {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    setNatural({ w, h });
    setCrop(fitAspectRect(activeRatio, w, h));
  }

  function changeAspect(id) {
    setAspectId(id);
    const ratio = ASPECTS.find((a) => a.id === id)?.ratio || null;
    if (natural.w && natural.h) {
      setCrop(fitAspectRect(ratio, natural.w, natural.h));
    }
  }

  function startDrag(mode, e) {
    e.preventDefault();
    e.stopPropagation();
    const box = stageRef.current?.getBoundingClientRect();
    if (!box || !box.width || !box.height) return;
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      box,
      initial: { ...crop },
    };
  }

  useEffect(() => {
    function onMove(e) {
      const d = dragRef.current;
      if (!d) return;
      const dx = (e.clientX - d.startX) / d.box.width;
      const dy = (e.clientY - d.startY) / d.box.height;
      const init = d.initial;

      if (d.mode === "move") {
        setCrop({
          ...init,
          x: clamp(init.x + dx, 0, 1 - init.w),
          y: clamp(init.y + dy, 0, 1 - init.h),
        });
        return;
      }

      const imgRatio = natural.w && natural.h ? natural.w / natural.h : 1;
      let left = init.x;
      let top = init.y;
      let right = init.x + init.w;
      let bottom = init.y + init.h;

      if (d.mode.includes("w")) left = clamp(init.x + dx, 0, right - MIN_CROP);
      if (d.mode.includes("e")) right = clamp(init.x + init.w + dx, left + MIN_CROP, 1);
      if (d.mode.includes("n")) top = clamp(init.y + dy, 0, bottom - MIN_CROP);
      if (d.mode.includes("s")) bottom = clamp(init.y + init.h + dy, top + MIN_CROP, 1);

      let w = right - left;
      let h = bottom - top;

      if (activeRatio) {
        const targetNormRatio = activeRatio / imgRatio;
        h = w / targetNormRatio;
        if (d.mode.includes("n")) {
          top = bottom - h;
          if (top < 0) {
            top = 0;
            h = bottom;
            w = h * targetNormRatio;
            if (d.mode.includes("w")) left = right - w;
          }
        } else {
          if (top + h > 1) {
            h = 1 - top;
            w = h * targetNormRatio;
            if (d.mode.includes("w")) left = right - w;
          }
        }
        if (left < 0) {
          left = 0;
          w = right;
          h = w / targetNormRatio;
        }
        if (left + w > 1) {
          w = 1 - left;
          h = w / targetNormRatio;
        }
        if (w < MIN_CROP || h < MIN_CROP) return;
      }

      setCrop({ x: left, y: top, w, h });
    }

    function onUp() {
      dragRef.current = null;
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [activeRatio, natural.w, natural.h]);

  async function applyCrop() {
    if (!imgRef.current || !natural.w || !natural.h) return;
    setWorking(true);
    setError("");
    try {
      const sx = Math.round(crop.x * natural.w);
      const sy = Math.round(crop.y * natural.h);
      const sw = Math.max(1, Math.round(crop.w * natural.w));
      const sh = Math.max(1, Math.round(crop.h * natural.h));

      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(imgRef.current, sx, sy, sw, sh, 0, 0, sw, sh);

      const mime =
        source.file?.type === "image/png"
          ? "image/png"
          : source.file?.type === "image/jpeg"
            ? "image/jpeg"
            : "image/webp";
      const ext = mime === "image/png" ? "png" : mime === "image/jpeg" ? "jpg" : "webp";

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.92));
      if (!blob) throw new Error("Could not export cropped image.");
      const baseName = (source.name || source.file?.name || "image").replace(/\.[^.]+$/, "");
      const croppedFile = new File([blob], `${baseName}-cropped.${ext}`, { type: blob.type || mime });
      await onApply(croppedFile);
    } catch (err) {
      setError(err?.message || "Crop failed.");
      setWorking(false);
    }
  }

  const pixelW = Math.round(crop.w * natural.w);
  const pixelH = Math.round(crop.h * natural.h);

  return (
    <div className="crop-modal-backdrop" role="dialog" aria-modal="true" aria-label="Crop image">
      <div className="crop-modal">
        <div className="crop-modal-head">
          <div>
            <strong>
              <Crop size={16} /> Crop {kind === "cover" ? "cover photograph" : "story image"}
            </strong>
            {natural.w > 0 && (
              <small>
                Selection: {pixelW} × {pixelH} px
              </small>
            )}
          </div>
          <button type="button" aria-label="Close cropper" onClick={onCancel} disabled={working}>
            <X size={18} />
          </button>
        </div>

        <div className="crop-aspect-bar">
          {ASPECTS.map((a) => (
            <button
              key={a.id}
              type="button"
              className={aspectId === a.id ? "selected" : ""}
              onClick={() => changeAspect(a.id)}
            >
              {a.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCrop({ x: 0, y: 0, w: 1, h: 1 })}
            title="Select full image"
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>

        <div className="crop-stage-wrap">
          <div className="crop-stage" ref={stageRef}>
            {imgUrl && (
              <img
                ref={imgRef}
                src={imgUrl}
                alt="Crop preview"
                crossOrigin={imgUrl.startsWith("http") ? "anonymous" : undefined}
                onLoad={onImageLoad}
                draggable={false}
              />
            )}
            {natural.w > 0 && (
              <div
                className="crop-box"
                style={{
                  left: `${crop.x * 100}%`,
                  top: `${crop.y * 100}%`,
                  width: `${crop.w * 100}%`,
                  height: `${crop.h * 100}%`,
                }}
                onPointerDown={(e) => startDrag("move", e)}
              >
                {["nw", "ne", "sw", "se"].map((dir) => (
                  <span
                    key={dir}
                    className={`crop-handle ${dir}`}
                    onPointerDown={(e) => startDrag(dir, e)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {error && <p role="alert" className="crop-error">{error}</p>}

        <div className="crop-modal-actions">
          <button type="button" onClick={onCancel} disabled={working}>
            Cancel
          </button>
          {source.file && onOriginal && (
            <button
              type="button"
              disabled={working}
              onClick={() => onOriginal(source.file)}
            >
              Use original
            </button>
          )}
          <button
            type="button"
            className="action"
            disabled={working || !natural.w}
            onClick={applyCrop}
          >
            {working ? "Uploading…" : "Crop & apply"}
          </button>
        </div>
      </div>
    </div>
  );
}
