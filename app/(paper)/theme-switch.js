"use client";

import { Moon, Sun } from "lucide-react";

export default function ThemeSwitch({ dark }) {
  return (
    <label className="theme-switch">
      <input type="checkbox" role="switch" aria-label="डार्क मोड"
        defaultChecked={dark}
        onChange={event => {
          const theme = event.target.checked ? "dark" : "light";
          document.cookie = `paper_theme=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
        }}
      />
      <span className="theme-track" aria-hidden="true">
        <Sun size={15} /><Moon size={15} />
      </span>
    </label>
  );
}
