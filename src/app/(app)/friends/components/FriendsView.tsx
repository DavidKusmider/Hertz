'use client';

import Link from "next/link";
import { useRef, useState } from "react";
import { HiMagnifyingGlass, HiUserPlus } from 'react-icons/hi2';
import AddFriendModal from "./AddFriendModal";
import FriendRow from "./FriendRow";
import { useHertz, useSignal } from "@/app/components/shell/HertzProvider";
import KeyWave from "@/app/components/signal/KeyWave";
import SignalCode from "@/app/components/signal/SignalCode";
import EmptyState from "@/app/components/ui/EmptyState";
import type { Text } from "@/i18n";
import { useT } from "@/i18n/client";
import { plain } from "@/utils/text";
import type { Person, Relation } from "@/types";

const FriendsView = () => {
  const t = useT();
  const { me, people, person, relations, reload } = useHertz();
  const [search, setSearch] = useState("");
  // Those who come later are shown as arriving.
  const known = useRef(new Set(people.map(({ id }) => id)));
  const [isAdding, setIsAdding] = useState(false);
  const signal = useSignal(me);

  const otherOf = (link: Relation) => person(link.id_user === me.id ? link.id_other_user : link.id_user);
  const pick = (test: (link: Relation) => boolean) => relations.filter(test).map(otherOf).filter((one): one is Person => !!one);
  const sections: { title: Text, kind: "received" | "sent" | "friend" | "other", list: Person[] }[] = [
    { title: "Requests for you", kind: "received", list: pick((link) => link.state_relation === 0 && link.id_other_user === me.id) },
    { title: "Requests you sent", kind: "sent", list: pick((link) => link.state_relation === 0 && link.id_user === me.id) },
    { title: "Your friends", kind: "friend", list: pick((link) => link.state_relation === 1) },
  ];
  const linked = new Set(relations.flatMap((link) => [link.id_user, link.id_other_user]));
  // Without a key there is nothing to encrypt for: they have not finished signing up.
  const others = people.filter((one) => one.public_key && !linked.has(one.id));
  const words = plain(search.trim());
  const matches = (list: Person[]) => list.filter((one) => plain(one.user_pseudo).includes(words));
  // The people who just arrived come first.
  const isNew = (one: Person) => !known.current.has(one.id);
  const suggestions = matches(others).sort((a, b) => Number(isNew(b)) - Number(isNew(a)));
  const shown = [...sections, { title: "Other people on Hertz" as Text, kind: "other" as const, list: suggestions.slice(0, words ? 20 : 5) }]
    .map((section) => ({ ...section, list: matches(section.list) })).filter(({ list }) => list.length);

  return (
    <main className="flex flex-1 flex-col overflow-y-auto">
      <AddFriendModal people={others} isOpen={isAdding} onClose={() => setIsAdding(false)} />

      <section className="bg-sky px-5 py-6 md:px-10" aria-labelledby="your-signal">
        <div className="flex max-w-3xl flex-wrap items-center gap-x-8 gap-y-3">
          <div>
            <h2 id="your-signal" className="font-semibold">{t("Your signal, {name}", { name: me.user_pseudo })}</h2>
            <SignalCode signal={signal} className="display mt-1 text-2xl" />
          </div>
          <KeyWave signal={signal} className="h-14 min-w-48 flex-1" />
          <p className="w-full max-w-prose text-sm">
            {t("It is drawn from your key. Compare it with your friends in person or on a call: if both screens show the same one, you are talking to the right person.")}{" "}
            <Link href="/security#signal" className="font-semibold underline underline-offset-4">{t("See how it works")}</Link>
          </p>
        </div>
      </section>

      <div className="flex w-full max-w-3xl flex-1 flex-col px-5 py-6 md:px-10">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h1 className="display text-3xl">{t("Friends")}</h1>
          <button type="button" className="btn btn-main" onClick={() => {
            reload();
            setIsAdding(true);
          }}>
            <HiUserPlus size={20} aria-hidden="true" />
            {t("Add a friend")}
          </button>
        </div>
        <div className="relative mb-6">
          <HiMagnifyingGlass size={20} aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-muted" />
          <input type="search" className="field !pl-10" autoComplete="off" maxLength={40} value={search}
            aria-label={t("Search friends and people")} placeholder={t("Search friends and people")} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {words && !shown.length && <p className="text-muted" role="status">{t("Nobody is called “{name}”.", { name: search.trim() })}</p>}
        {!words && relations.length === 0 && <EmptyState title={t("No friends yet")}>{t("Send a request. Once it is accepted, you can write to each other.")}</EmptyState>}
        {shown.map(({ title, kind, list }) => (
          <section key={kind} aria-label={t(title)} className="mb-6">
            <h2 className="font-semibold text-muted">{t(title)}</h2>
            <ul className="divide-y divide-line">{list.map((one) => <FriendRow key={one.id} friend={one} kind={kind} isNew={isNew(one)} />)}</ul>
          </section>
        ))}
      </div>
    </main>
  );
};

export default FriendsView;
