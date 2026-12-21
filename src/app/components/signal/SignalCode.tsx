'use client';

import { useT } from "@/i18n/client";
import { keyCode } from "@/utils/wave";

/** The first 64 bits of a fingerprint, in four groups to read aloud. */
const SignalCode: React.FC<{ signal: string | null, className?: string }> = ({ signal, className = "text-sm text-muted" }) => {
  const t = useT();
  return <p className={`${className} tabular-nums`}>{signal ? keyCode(signal) : t("No key yet")}</p>;
};

export default SignalCode;
