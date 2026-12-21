import Link from "next/link";
import clsx from "clsx";
import AvatarGroup from "@/app/components/AvatarGroup";
import { Group, UserMetadata } from "@/types/databases.types";

interface ConversationBoxProps {
  group: Group,
  members: UserMetadata[],
  selected: boolean,
}

const ConversationBox: React.FC<ConversationBoxProps> = ({ group, members, selected }) => (
  <Link
    href={`/conversations/${group.id}`}
    aria-current={selected ? 'page' : undefined}
    className={clsx(`
      w-full
      flex
      items-center
      space-x-3
      p-3
      hover:bg-neutral-100
      rounded-lg
      transition
    `, selected ? 'bg-neutral-100' : 'bg-white')}
  >
    <AvatarGroup users={members} />
    <span className="min-w-0 flex-1 truncate text-sm font-medium text-black">{group.group_name}</span>
  </Link>
);

export default ConversationBox;
