'use client';

import clsx from 'clsx';
import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { useAction, useHertz, useSignal } from '@/app/components/shell/HertzProvider';
import Avatar from '@/app/components/signal/Avatar';
import KeyWave from '@/app/components/signal/KeyWave';
import SignalCode from '@/app/components/signal/SignalCode';
import { useT } from '@/i18n/client';
import { acceptFriend, askFriend, openDirect, removeFriend } from '@/server/actions';
import type { Person } from '@/types';

const FriendRow: React.FC<{ friend: Person, kind: "received" | "sent" | "friend" | "other", isNew?: boolean }> = ({ friend, kind, isNew }) => {
  const t = useT();
  const router = useRouter();
  const run = useAction();
  const { isOnline, reload } = useHertz();
  const signal = useSignal(friend);
  const [isLoading, setIsLoading] = useState(false);
  const name = friend.user_pseudo;

  const work = async (action: () => Promise<unknown>) => {
    setIsLoading(true);
    await action();
    setIsLoading(false);
  };
  const write = async () => {
    const result = await run(openDirect(friend.id));
    if (!result) return;
    await reload();
    router.push(`/conversations/${result.id}`);
  };

  return (
    <li className={clsx("lively flex flex-wrap items-center gap-x-4 gap-y-1 py-3", isNew && "arrive")}>
      <Avatar user={friend} isOnline={kind === "friend" && isOnline(friend.id)} className="h-12 w-12" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{name}{friend.is_demo && kind === "other" && <span className="ml-2 text-sm font-normal text-muted">{t("Demo account")}</span>}</p>
        <SignalCode signal={signal} />
      </div>
      {kind === "friend" && <KeyWave signal={signal} className="hidden h-9 w-36 text-signal lg:block" />}
      <div className="flex">
        {kind === "friend" && <button type="button" disabled={isLoading} aria-label={t("Write to {name}", { name })} className="btn btn-quiet !text-signal" onClick={() => work(write)}>{t("Write")}</button>}
        {kind === "received" && <button type="button" disabled={isLoading} aria-label={t("Accept {name}", { name })} className="btn btn-main" onClick={() => work(() => run(acceptFriend(friend.id)))}>{t("Accept")}</button>}
        {kind === "other" ? (
          <button type="button" disabled={isLoading} aria-label={t("Send a request to {name}", { name })} className="btn btn-quiet !text-signal" onClick={() => work(async () => {
            const result = await run(askFriend(friend.id));
            if (result) toast.success(t(result.accepted ? "You are now friends." : "Request sent."));
          })}>{t("Send a request")}</button>
        ) : <button type="button" disabled={isLoading} className="btn btn-quiet !text-needle" onClick={() => work(() => run(removeFriend(friend.id)))}
          aria-label={t(kind === "friend" ? "Remove {name}" : kind === "sent" ? "Cancel the request to {name}" : "Refuse {name}", { name })}>
          {t(kind === "friend" ? "Remove" : kind === "sent" ? "Cancel" : "Refuse")}
        </button>}
      </div>
    </li>
  );
}

export default FriendRow;
