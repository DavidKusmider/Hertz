'use client';

import clsx from "clsx";
import Image from "next/image";
import { useState } from "react";
import { signalOf } from "@/crypto/envelope";
import { useT } from "@/i18n/client";
import { keyTint, keyWave } from "@/utils/wave";
import type { Person } from "@/types";

interface AvatarProps {
  user?: Person;
  isOnline?: boolean;
  className?: string;
}

/** The picture of a person, or the wave of their key. */
const Avatar: React.FC<AvatarProps> = ({ user, isOnline, className = 'h-10 w-10' }) => {
  const t = useT();
  const [failed, setFailed] = useState<string | null>(null);
  const picture = user?.user_profile_picture;
  const signal = signalOf(user?.public_key);

  return (
    <span className={clsx('relative block shrink-0', className)}>
      <span className="avatar relative block h-full w-full overflow-hidden" style={{ background: signal ? `var(--key-${keyTint(signal)})` : 'var(--raised)' }}>
        {picture && failed !== picture ? (
          <Image fill sizes="128px" src={picture} unoptimized={picture.startsWith('/')} onError={() => setFailed(picture)} className="object-cover" alt="" />
        ) : (
          <svg viewBox="0 0 44 44" aria-hidden="true" className="h-full w-full text-ink">
            <path d={signal ? keyWave(signal, 44, 30, 0.5) : "M0 15H44"} transform="translate(0 7)" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {isOnline && <span className="online-dot"><span className="sr-only">{t("Online")}</span></span>}
    </span>
  );
}

export default Avatar;
