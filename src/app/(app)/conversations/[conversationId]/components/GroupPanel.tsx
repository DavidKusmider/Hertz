'use client';

import { useRef, useState } from 'react'
import { useAction, useHertz } from '@/app/components/shell/HertzProvider';
import Avatar from '@/app/components/signal/Avatar';
import KeyWave from '@/app/components/signal/KeyWave';
import SignalCode from '@/app/components/signal/SignalCode';
import Modal from '@/app/components/ui/Modal';
import PersonPicker from '@/app/components/ui/PersonPicker';
import { signalOf } from '@/crypto/envelope';
import type { Text } from '@/i18n';
import { useT } from '@/i18n/client';
import { addMember, deleteGroup, removeMember, setTimer } from '@/server/actions';
import type { Conversation, Person } from "@/types";

const TIMERS: [number | null, Text][] = [[null, "Never"], [3600, "After 1 hour"], [86400, "After 1 day"], [604800, "After 1 week"], [2592000, "After 30 days"]];

/** Members and their signals, the timer, and the way out. */
const GroupPanel: React.FC<{ conversation: Conversation, isOpen: boolean, onClose: () => void }> = ({ conversation, isOpen, onClose }) => {
  const t = useT();
  const run = useAction();
  const { me, people, person, relations, titleOf } = useHertz();
  const [next, setNext] = useState<"add" | "leave" | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { id, is_direct, members } = conversation;
  const isCreator = conversation.creator === me.id && !is_direct;
  const all = members.map(person).filter((one): one is Person => !!one);
  const candidates = people.filter((one) => !members.includes(one.id)
    && relations.some((link) => link.state_relation === 1 && [link.id_user, link.id_other_user].includes(one.id)));

  // One dialog at a time: the next one opens once the panel is closed.
  const queued = useRef<typeof next>(null);
  const goTo = (step: typeof next) => {
    queued.current = step;
    onClose();
  };
  const work = async (action: () => Promise<unknown>) => {
    setIsLoading(true);
    await action();
    setIsLoading(false);
  };

  return (
    <>
      <Modal sheet isOpen={isOpen} onClose={onClose} title={titleOf(conversation)} afterLeave={() => {
        setNext(queued.current);
        queued.current = null;
      }}>
        <p className="text-sm text-muted">{t("Each member has a signal, drawn from their key. If it changes, their key has changed.")}</p>
        <ul className="my-4 divide-y divide-line">
          {all.map((member) => (
            <li key={member.id} className="flex items-center gap-3 py-3">
              <Avatar user={member} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{member.user_pseudo}</p>
                <SignalCode signal={signalOf(member.public_key)} />
              </div>
              {isCreator && member.id !== me.id ? (
                <button type="button" aria-label={t("Remove {name}", { name: member.user_pseudo })} disabled={isLoading} className="btn btn-quiet !px-2 !text-needle"
                  onClick={() => work(() => run(removeMember(id, member.id)))}>{t("Remove")}</button>
              ) : <KeyWave signal={signalOf(member.public_key)} className="h-8 w-20 text-signal" />}
            </li>
          ))}
        </ul>
        {isCreator && <button type="button" className="btn btn-main mb-6 self-start" onClick={() => goTo("add")}>{t("Add a member")}</button>}
        <div className="mb-6">
          <label htmlFor="timer" className="mb-1.5 block text-sm font-semibold">{t("New messages disappear")}</label>
          <select id="timer" className="field" disabled={isLoading} value={conversation.ttl ?? ""}
            onChange={({ target }) => work(() => run(setTimer(id, target.value ? Number(target.value) : null)))}>
            {TIMERS.map(([seconds, label]) => <option key={label} value={seconds ?? ""}>{t(label)}</option>)}
          </select>
        </div>
        {!is_direct && <button type="button" className="btn btn-quiet mt-auto !text-needle" onClick={() => goTo("leave")}>{t(isCreator ? "Delete conversation" : "Leave conversation")}</button>}
      </Modal>

      <Modal isOpen={next === "add"} onClose={() => setNext(null)} title={t("Add a member")}>
        <p className="mb-4 text-sm text-muted">{t("New members can only read the messages sent after they join.")}</p>
        <PersonPicker people={candidates} selected={selected} onChange={setSelected} />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" onClick={() => setNext(null)}>{t("Cancel")}</button>
          <button type="button" className="btn btn-main" disabled={isLoading || !selected.length} onClick={() => work(async () => {
            if (await run(addMember(id, selected[0]))) setNext(null);
            setSelected([]);
          })}>{t("Add to the group")}</button>
        </div>
      </Modal>

      <Modal isOpen={next === "leave"} onClose={() => setNext(null)} title={t(isCreator ? "Delete “{name}”?" : "Leave “{name}”?", { name: titleOf(conversation) })}>
        <p className="mb-6 text-muted">
          {t(isCreator ? "The group and all its messages are deleted for everyone. This cannot be undone." : "You will no longer see its messages.")}
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" disabled={isLoading} onClick={() => setNext(null)}>{t("Cancel")}</button>
          <button type="button" className="btn btn-danger" disabled={isLoading} onClick={() => work(() => run(isCreator ? deleteGroup(id) : removeMember(id, me.id)))}>
            {t(isCreator ? "Delete" : "Leave")}
          </button>
        </div>
      </Modal>
    </>
  )
}

export default GroupPanel;
