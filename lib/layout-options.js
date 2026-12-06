import { desks } from "@/app/news";
import defaultLayout from "./default-layout.json";

export const destinations = {
  "/": "मुखपृष्ठ",
  ...Object.fromEntries(Object.entries(desks).map(([id, name]) => ["/section/" + id, name])),
  "/updates": "न्यूज़ फ्लैश",
  "/search": "खोजें",
};

export { defaultLayout };

export function validLayout(value) {
  const label = text => typeof text === "string" && text.trim().length > 0 && text.length <= 96;
  return Object.keys(defaultLayout.headings).every(key => label(value?.headings?.[key])) &&
    Array.isArray(value.menu) && value.menu.length > 0 && value.menu.length <= Object.keys(destinations).length &&
    value.menu.every(item => item && Object.hasOwn(destinations, item.href) && label(item.label)) &&
    new Set(value.menu.map(item => item.href)).size === value.menu.length &&
    Array.isArray(value.sections) && value.sections.length === defaultLayout.sections.length &&
    defaultLayout.sections.every(({id}) => value.sections.some(item => item?.id === id && typeof item.visible === "boolean")) &&
    value.sections.some(item => item.visible);
}
