'use client';

import { useState } from "react";
import { HiUserPlus } from 'react-icons/hi2';
import AddFriendModal from "./AddFriendModal";
import FriendRow from "./FriendRow";
import KeyWave from "@/app/components/signal/KeyWave";
import EmptyState from "@/app/components/ui/EmptyState";
import { keyCode } from "@/utils/wave";
import { UserMetadata } from "@/types/databases.types";

interface FriendsViewProps {
  me?: UserMetadata;
  friends: UserMetadata[];
  others: UserMetadata[];
}

const FriendsView: React.FC<FriendsViewProps> = ({ me, friends, others }) => {
  const [isAdding, setIsAdding] = useState(false);

  return (
    <main className="flex flex-1 flex-col overflow-y-auto">
      <AddFriendModal people={others} isOpen={isAdding} onClose={() => setIsAdding(false)} />

      {me?.signal && (
        <section className="bg-sky px-5 py-6 md:px-10" aria-labelledby="your-signal">
          <div className="flex max-w-3xl flex-wrap items-center gap-x-8 gap-y-3">
            <div>
              <h2 id="your-signal" className="font-semibold">Your signal, {me.user_pseudo}</h2>
              <p className="display mt-1 text-2xl tabular-nums">{keyCode(me.signal)}</p>
            </div>
            <KeyWave signal={me.signal} className="h-14 min-w-48 flex-1" />
            <p className="w-full max-w-prose text-sm">
              It is drawn from your key. Compare it with your friends in person or on a call:
              if both screens show the same one, you are talking to the right person.
            </p>
          </div>
        </section>
      )}

      <div className="flex w-full max-w-3xl flex-1 flex-col px-5 py-6 md:px-10">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h1 className="display text-3xl">Friends</h1>
          <button type="button" className="btn btn-main" onClick={() => setIsAdding(true)}>
            <HiUserPlus size={20} aria-hidden="true" />
            Add a friend
          </button>
        </div>
        {friends.length ? (
          <ul className="divide-y divide-line">
            {friends.map((friend) => <FriendRow key={friend.id} friend={friend} />)}
          </ul>
        ) : (
          <EmptyState title="No friends yet">Add someone to keep their signal close.</EmptyState>
        )}
      </div>
    </main>
  );
};

export default FriendsView;
