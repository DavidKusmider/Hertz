'use client';

import clsx from "clsx";
import { useEffect, useState } from "react";
import { useT } from "@/i18n/client";
import { reveal } from "@/utils/reveal";
import { looks, toLook, type Look } from "@/utils/looks";

/** Changes colours, letters, shapes and animations of the whole site. */
const LookPicker: React.FC<{ detailed?: boolean }> = ({ detailed }) => {
  const t = useT();
  const [look, setLook] = useState<Look | null>(null);
  useEffect(() => setLook(toLook(document.documentElement.dataset.look)), []);

  const choose = (event: React.MouseEvent, id: Look) => {
    setLook(id);
    reveal(event, () => { document.documentElement.dataset.look = id; });
    document.cookie = `look=${id}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  };

  return (
    <div role="group" aria-label={t("Look")} className={detailed ? "grid gap-3 sm:grid-cols-2" : "flex flex-wrap gap-2"}>
      {looks.map(({ id, name, hint }) => (
        <button key={id} type="button" data-look={id} aria-pressed={look === id} onClick={(event) => choose(event, id)}
          className={clsx("look-card overflow-hidden rounded-control border-2 text-left text-ink", look === id ? "border-ink" : "border-transparent")}>
          <span className={clsx("bg-sky flex items-center gap-2", detailed ? "h-20 px-4" : "h-10 px-3")}>
            <svg viewBox="0 0 48 20" aria-hidden="true" className={clsx("key-wave overflow-visible", detailed ? "w-20" : "w-8")}>
              <path d="M2 10c4 0 4-8 8-8s4 16 8 16 4-16 8-16 4 16 8 16 4-8 8-8h4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            {!detailed && <span className="text-sm font-semibold">{name}</span>}
          </span>
          {detailed && (
            <span className="block bg-surface px-4 py-3">
              <span className="display block text-lg">{name}</span>
              <span className="block text-sm text-muted">{t(hint)}</span>
            </span>
          )}
        </button>
      ))}
    </div>
  );
};

export default LookPicker;
