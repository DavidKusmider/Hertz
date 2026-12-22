'use client';

import { useT } from "@/i18n/client";
import { reveal } from "@/utils/reveal";

/** Switches between day and night. Without a choice, the system decides. */
const ThemeButton: React.FC<{ className?: string, showLabel?: boolean }> = ({ className = 'icon-btn', showLabel }) => {
  const t = useT();
  const toggle = (event: React.MouseEvent) => {
    const root = document.documentElement;
    const current = root.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    reveal(event, () => { root.dataset.theme = next; });
    document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  };

  return (
    <button type="button" onClick={toggle} aria-label={t("Theme: light or dark")} title={t("Theme: light or dark")} className={className}>
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
      </svg>
      {showLabel && t("Theme")}
    </button>
  );
};

export default ThemeButton;
