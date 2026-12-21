import Avatar from "./Avatar";
import { Person } from "@/types";

/** Up to two members, overlapping. */
const AvatarStack: React.FC<{ users: Person[], isOnline?: boolean }> = ({ users, isOnline }) => {
  if (users.length < 2) return <Avatar user={users[0]} isOnline={isOnline} />;
  return (
    <span className="relative block h-10 w-10 shrink-0">
      <Avatar user={users[0]} className="!absolute right-0 top-0 h-7 w-7" />
      <span className="absolute bottom-0 left-0 rounded-full bg-surface p-0.5">
        <Avatar user={users[1]} className="h-6 w-6" />
      </span>
    </span>
  );
};

export default AvatarStack;
