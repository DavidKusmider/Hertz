'use client';

import AvatarImage from "./AvatarImage";
import { UserMetadata } from "@/types/databases.types";

interface AvatarGroupProps {
  users?: UserMetadata[];
};

const AvatarGroup: React.FC<AvatarGroupProps> = ({
  users = []
}) => {
  const slicedUsers = users.slice(0, 3);

  const positionMap = {
    0: 'top-0 left-[12px]',
    1: 'bottom-0',
    2: 'bottom-0 right-0'
  }

  return (
    <div className="relative h-11 w-11">
      {slicedUsers.map((user, index) => (
        <div
          key={index}
          className={`
            absolute
            inline-block
            rounded-full
            overflow-hidden
            h-[21px]
            w-[21px]
            ${positionMap[index as keyof typeof positionMap]}
          `}>
          <AvatarImage user={user} />
        </div>
      ))}
    </div>
  );
}

export default AvatarGroup;
