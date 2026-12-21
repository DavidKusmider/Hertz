'use client';

import { useEffect, useMemo, useState } from "react";
import { useHertz } from "@/app/components/shell/HertzProvider";
import SignalCode from "@/app/components/signal/SignalCode";
import { knownSignal, trustSignal } from "@/crypto/deviceStore";
import { signalOf } from "@/crypto/envelope";
import { useT } from "@/i18n/client";
import type { Conversation, Person } from "@/types";

/** Warns when the key of a member is not the one this device has seen before. */
const KeyChanges: React.FC<{ conversation: Conversation }> = ({ conversation }) => {
  const t = useT();
  const { me, person } = useHertz();
  const [changed, setChanged] = useState<string[]>([]);
  const members = useMemo(() => conversation.members.filter((id) => id !== me.id).map(person)
    .filter((one): one is Person => !!one?.public_key), [conversation.members, me.id, person]);

  useEffect(() => {
    let stale = false;
    Promise.all(members.map(async ({ id, public_key }) => {
      const signal = signalOf(public_key)!;
      const known = await knownSignal(me.id, id);
      if (!known) await trustSignal(me.id, id, signal);
      return known && known !== signal ? id : null;
    })).then((ids) => !stale && setChanged(ids.filter((id): id is string => !!id))).catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [members, me.id]);

  return members.filter(({ id }) => changed.includes(id)).map((member) => (
    <div key={member.id} role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface px-5 py-3">
      <div className="min-w-60 flex-1">
        <p className="font-semibold text-needle">{t("The key of {name} has changed", { name: member.user_pseudo })}</p>
        <p className="text-sm">{t("They may have started again with new words. To be sure, call them and compare this code:")}</p>
        <SignalCode signal={signalOf(member.public_key)} className="font-semibold" />
      </div>
      <button type="button" className="btn btn-main" onClick={async () => {
        await trustSignal(me.id, member.id, signalOf(member.public_key)!);
        setChanged((ids) => ids.filter((id) => id !== member.id));
      }}>{t("It is the same")}</button>
    </div>
  ));
};

export default KeyChanges;
