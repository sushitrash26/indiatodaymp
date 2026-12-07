import { desks } from "@/app/news";
import defaultLayout from "./default-layout.json";
import { cleanFont, cleanHexColor, isAllowedFont } from "./story-fonts";

export const destinations = {
  "/": "मुखपृष्ठ",
  ...Object.fromEntries(Object.entries(desks).map(([id, name]) => ["/section/" + id, name])),
  "/updates": "न्यूज़ फ्लैश",
  "/search": "खोजें",
};

export { defaultLayout };

export function isValidMenuHref(href) {
  if (typeof href !== "string" || !href.trim() || href.length > 300) return false;
  if (Object.hasOwn(destinations, href)) return true;
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function isValidOptionalUrl(href) {
  if (!href) return true;
  if (typeof href !== "string" || href.length > 300) return false;
  if (href.startsWith("/")) return !href.startsWith("//");
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function isValidLogoAsset(url) {
  if (typeof url !== "string") return false;
  return (
    url === "/india-today-mp.png" ||
    /^\/media\/[a-f0-9-]{36}$/.test(url) ||
    /^\/photos\/[a-z]+\.webp$/.test(url)
  );
}

export function normalizeLayout(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    headings: { ...defaultLayout.headings, ...(src.headings || {}) },
    brand: { ...defaultLayout.brand, ...(src.brand || {}) },
    topBar: { ...defaultLayout.topBar, ...(src.topBar || {}) },
    widgets: { ...defaultLayout.widgets, ...(src.widgets || {}) },
    breaking: { ...defaultLayout.breaking, ...(src.breaking || {}) },
    counts: { ...defaultLayout.counts, ...(src.counts || {}) },
    pinnedLeadSlug: typeof src.pinnedLeadSlug === "string" ? src.pinnedLeadSlug : "",
    showcaseDesks: Array.isArray(src.showcaseDesks) ? src.showcaseDesks : [],
    menu: Array.isArray(src.menu) && src.menu.length ? src.menu : defaultLayout.menu,
    sections: Array.isArray(src.sections) && src.sections.length ? src.sections : defaultLayout.sections,
    footer: {
      ...defaultLayout.footer,
      ...(src.footer || {}),
      social: { ...defaultLayout.footer.social, ...(src.footer?.social || {}) },
    },
  };
}

export function validLayout(value) {
  const label = (text, max = 96) => typeof text === "string" && text.trim().length > 0 && text.length <= max;
  const optText = (text, max = 160) => typeof text === "string" && text.length <= max;

  if (!value || typeof value !== "object") return false;
  const headingsOk = Object.keys(defaultLayout.headings).every((key) => label(value?.headings?.[key]));
  const menuOk =
    Array.isArray(value.menu) &&
    value.menu.length > 0 &&
    value.menu.length <= 28 &&
    value.menu.every((item) => item && isValidMenuHref(item.href) && label(item.label)) &&
    new Set(value.menu.map((item) => item.href)).size === value.menu.length;

  const sectionsOk =
    Array.isArray(value.sections) &&
    value.sections.length === defaultLayout.sections.length &&
    defaultLayout.sections.every(({ id }) =>
      value.sections.some((item) => item?.id === id && typeof item.visible === "boolean"),
    ) &&
    value.sections.some((item) => item.visible);

  if (!headingsOk || !menuOk || !sectionsOk) return false;

  const brand = value.brand || defaultLayout.brand;
  if (
    !isValidLogoAsset(brand.logo) ||
    !cleanHexColor(brand.accent) ||
    !["light", "dark"].includes(brand.defaultTheme) ||
    !isAllowedFont(brand.displayFont) ||
    !isAllowedFont(brand.bodyFont)
  ) {
    return false;
  }

  const topBar = value.topBar || defaultLayout.topBar;
  if (!label(topBar.location, 80)) return false;

  const widgets = value.widgets || defaultLayout.widgets;
  if (!Object.keys(defaultLayout.widgets).every((k) => typeof widgets[k] === "boolean")) {
    return false;
  }

  const breaking = value.breaking || defaultLayout.breaking;
  if (!label(breaking.label, 32) || !optText(breaking.text, 200) || !isValidOptionalUrl(breaking.href)) {
    return false;
  }

  const counts = value.counts || defaultLayout.counts;
  if (
    !Number.isInteger(counts.leadSlides) ||
    counts.leadSlides < 1 ||
    counts.leadSlides > 8 ||
    !Number.isInteger(counts.updates) ||
    counts.updates < 1 ||
    counts.updates > 8 ||
    ![3, 6, 9].includes(counts.picks)
  ) {
    return false;
  }

  if (typeof (value.pinnedLeadSlug ?? "") !== "string" || (value.pinnedLeadSlug || "").length > 120) {
    return false;
  }

  const showcase = value.showcaseDesks || [];
  if (
    !Array.isArray(showcase) ||
    showcase.length > 2 ||
    !showcase.every((d) => Object.hasOwn(desks, d)) ||
    new Set(showcase).size !== showcase.length
  ) {
    return false;
  }

  const footer = value.footer || defaultLayout.footer;
  if (
    !label(footer.tagline, 160) ||
    !optText(footer.copyright || "", 120) ||
    typeof footer.showRss !== "boolean" ||
    !Object.keys(defaultLayout.footer.social).every((k) => isValidOptionalUrl(footer.social?.[k] || ""))
  ) {
    return false;
  }

  return true;
}

export function layoutStyleVars(brand) {
  if (!brand) return undefined;
  const accent = cleanHexColor(brand.accent);
  const display = cleanFont(brand.displayFont);
  const body = cleanFont(brand.bodyFont);
  const vars = {};
  if (accent && accent.toLowerCase() !== "#d31017") vars["--red"] = accent;
  if (display) vars["--display"] = `"${display}", "Noto Serif Devanagari", "Tiro Devanagari Hindi", Georgia, serif`;
  if (body) vars["--ui"] = `"${body}", "Hind", "Noto Sans Devanagari", Arial, sans-serif`;
  return Object.keys(vars).length ? vars : undefined;
}
