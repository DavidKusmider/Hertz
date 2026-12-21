'use client';

import Image from "next/image";
import { useState } from "react";
import { UserMetadata } from "@/types/databases.types";

const PLACEHOLDER = '/images/placeholder.jpg';

/** The GitHub picture, or the placeholder when it is missing or unreachable. */
const AvatarImage: React.FC<{ user?: UserMetadata }> = ({ user }) => {
  const [failed, setFailed] = useState(false);
  const picture = user?.user_profile_picture;
  const src = !failed && picture?.startsWith('https://avatars.githubusercontent.com/') ? picture : PLACEHOLDER;

  return (
    <Image
      fill
      sizes="44px"
      src={src}
      unoptimized={src === PLACEHOLDER}
      onError={() => setFailed(true)}
      alt={user ? `${user.user_pseudo}'s avatar` : 'Avatar'}
    />
  );
};

export default AvatarImage;
