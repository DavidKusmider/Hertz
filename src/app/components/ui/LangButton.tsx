'use client';

import { useRouter } from "next/navigation";
import { useLang } from "@/i18n/client";

/** Named in the other language, for the people who need it. */
const LangButton: React.FC<{ className?: string }> = ({ className = "btn btn-quiet" }) => {
  const router = useRouter();
  const next = useLang() === "fr" ? "en" : "fr";
  return (
    <button type="button" lang={next} className={className} onClick={() => {
      document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
      router.refresh();
    }}>{next === "fr" ? "Français" : "English"}</button>
  );
};

export default LangButton;
