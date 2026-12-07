"use client";

const DEFAULT_MAX_DIMENSION = 1600;
const DEFAULT_QUALITY = 0.84;

function exportCanvas(canvas, quality, baseName) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.type === "image/webp") {
          resolve(new File([webpBlob], `${baseName}.webp`, { type: "image/webp" }));
          return;
        }
        canvas.toBlob(
          (jpegBlob) => {
            if (!jpegBlob) {
              reject(new Error("Could not compress image."));
              return;
            }
            resolve(new File([jpegBlob], `${baseName}.jpg`, { type: "image/jpeg" }));
          },
          "image/jpeg",
          quality,
        );
      },
      "image/webp",
      quality,
    );
  });
}

function fitDimensions(w, h, maxDimension) {
  const longest = Math.max(w, h);
  if (!maxDimension || longest <= maxDimension) return { width: w, height: h, resized: false };
  const scale = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
    resized: true,
  };
}

export async function renderCroppedImage(
  imgEl,
  { sx, sy, sw, sh },
  { maxDimension = DEFAULT_MAX_DIMENSION, quality = DEFAULT_QUALITY, name = "image" } = {},
) {
  const { width, height } = fitDimensions(sw, sh, maxDimension);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, width, height);
  const baseName = name.replace(/\.[^.]+$/, "");
  return exportCanvas(canvas, quality, `${baseName}-cropped`);
}

export async function compressImageFile(
  file,
  { maxDimension = DEFAULT_MAX_DIMENSION, quality = DEFAULT_QUALITY } = {},
) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image."));
      el.src = url;
    });
    const { width, height, resized } = fitDimensions(img.naturalWidth, img.naturalHeight, maxDimension);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);
    const baseName = (file.name || "image").replace(/\.[^.]+$/, "");
    const compressed = await exportCanvas(canvas, quality, baseName);
    if (file.type === "image/webp" && !resized && compressed.size >= file.size) {
      return file;
    }
    return compressed;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
