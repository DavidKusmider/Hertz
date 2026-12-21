import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { UserMetadata } from '@/types/databases.types';
import Avatar from '@/app/components/Avatar';
import { removeFriend } from '../actions';

const FriendBox: React.FC<{ friend: UserMetadata }> = ({ friend }) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleRemove = async () => {
    setIsLoading(true);
    const { error } = await removeFriend(friend.id);
    setIsLoading(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success(`${friend.user_pseudo} was removed from your friends.`);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3 py-2">
      <Avatar user={friend} />
      <div className="flex-1 truncate text-sm text-gray-500">{friend.user_pseudo}</div>
      <button
        type="button"
        disabled={isLoading}
        onClick={handleRemove}
        aria-label={`Remove ${friend.user_pseudo}`}
        className="disabled:opacity-50"
      >
        delete
      </button>
    </div>
  );
}

export default FriendBox;
