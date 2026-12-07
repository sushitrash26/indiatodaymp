export const STORY_FONTS = [
  ["Hind", "Hind — समाचार बॉडी"],
  ["Noto Sans Devanagari", "Noto Sans — आधुनिक हिंदी"],
  ["Noto Serif Devanagari", "Noto Serif — संपादकीय बोल्ड"],
  ["Tiro Devanagari Hindi", "Tiro — पारंपरिक सेरिफ़"],
  ["Mukta", "Mukta — प्रिंट स्पष्ट"],
  ["Karma", "Karma — लंबा लेख"],
  ["Rozha One", "Rozha One — बड़ा शीर्षक"],
  ["Kalam", "Kalam — हस्तलिखित"],
  ["Georgia", "Georgia"],
  ["Arial", "Arial"],
];

export const COLOR_SWATCHES = [
  ["#d31017", "Red"],
  ["#171b21", "Ink"],
  ["#155491", "Blue"],
  ["#087b43", "Green"],
  ["#7c3aed", "Purple"],
];

const ALLOWED_FONT_SET = new Set(STORY_FONTS.map(([name]) => name.toLowerCase()));

export function cleanFont(value) {
  const normalized = String(value || "").trim().replace(/^['"]|['"]$/g, "");
  if (!normalized) return "";
  const match = STORY_FONTS.find(([name]) => name.toLowerCase() === normalized.toLowerCase());
  return match ? match[0] : "";
}

export function cleanHexColor(value) {
  const hex = String(value || "").trim();
  return /^#[a-f\d]{6}$/i.test(hex) ? hex : "";
}

export function isAllowedFont(value) {
  return ALLOWED_FONT_SET.has(String(value || "").trim().replace(/^['"]|['"]$/g, "").toLowerCase());
}

export function buildTextStyle({ font, color, bold, italic } = {}) {
  const style = {};
  const f = cleanFont(font);
  const c = cleanHexColor(color);
  if (f) style.fontFamily = f;
  if (c) style.color = c;
  if (bold) style.fontWeight = 700;
  if (italic) style.fontStyle = "italic";
  return Object.keys(style).length ? style : undefined;
}
