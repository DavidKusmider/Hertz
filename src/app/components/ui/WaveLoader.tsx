'use client';

import { useT } from "@/i18n/client";

const WaveLoader = () => {
  const t = useT();
  return (

  <div role="status" aria-label={t("Loading")} className="grid h-full min-h-40 flex-1 place-items-center text-signal">
    <svg viewBox="0 0 120 40" className="wave-loader w-28" aria-hidden="true">
      <path
        d="M4 20c7 0 7-15 14-15s7 30 14 30 7-30 14-30 7 30 14 30 7-30 14-30 7 30 14 30 7-30 14-30 7 15 14 15"
        pathLength={100}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  </div>
  );
};

export default WaveLoader;
