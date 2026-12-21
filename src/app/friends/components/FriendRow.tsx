import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import Avatar from '@/app/components/signal/Avatar';
import KeyWave from '@/app/components/signal/KeyWave';
import { keyCode } from '@/utils/wave';
import { UserMetadata } from '@/types/databases.types';
import { removeFriend } from '../actions';

const FriendRow: React.FC<{ friend: UserMetadata }> = ({ friend }) => {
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
    <li className="flex items-center gap-4 py-3">
      <Avatar user={friend} className="h-12 w-12" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{friend.user_pseudo}</p>
        <p className="text-sm tabular-nums text-muted">{friend.signal ? keyCode(friend.signal) : 'No key yet'}</p>
      </div>
      <KeyWave signal={friend.signal} className="hidden h-9 w-44 text-signal sm:block" />
      <button
        type="button"
        disabled={isLoading}
        onClick={handleRemove}
        aria-label={`Remove ${friend.user_pseudo}`}
        className="btn btn-quiet !text-needle"
      >
        Remove
      </button>
    </li>
  );
}

export default FriendRow;
