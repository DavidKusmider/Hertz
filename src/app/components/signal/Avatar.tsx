'use client';

import clsx from "clsx";
import Image from "next/image";
import { useState } from "react";
import { keyTint, keyWave } from "@/utils/wave";
import { UserMetadata } from "@/types/databases.types";

interface AvatarProps {
  user?: UserMetadata;
  className?: string;
}

/** The GitHub picture, or the wave of the person's key. */
const Avatar: React.FC<AvatarProps> = ({ user, className = 'h-10 w-10' }) => {
  const [failed, setFailed] = useState(false);
  const picture = user?.user_profile_picture;
  const signal = user?.signal;

  return (
    <span
      className={clsx('relative block shrink-0 overflow-hidden rounded-full', className)}
      style={{ background: signal ? `var(--key-${keyTint(signal)})` : 'var(--raised)' }}
    >
      {!failed && picture?.startsWith('https://avatars.githubusercontent.com/') ? (
        <Image fill sizes="64px" src={picture} onError={() => setFailed(true)} alt="" />
      ) : (
        <svg viewBox="0 0 44 44" aria-hidden="true" className="h-full w-full text-ink">
          <path
            d={signal ? keyWave(signal, 44, 30, 0.5) : "M0 15H44"}
            transform="translate(0 7)"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}

export default Avatar;
