'use client';

import { useRef, useState } from 'react'
import { HiArrowRightOnRectangle, HiPaintBrush, HiTrash, HiUserPlus } from 'react-icons/hi2';
import CustomizeModal from './CustomizeModal';
import SharedView, { KINDS, Photo } from './SharedView';
import { useShared, type Kind } from './useShared';
import { useAction, useHertz } from '@/app/components/shell/HertzProvider';
import Avatar from '@/app/components/signal/Avatar';
import ConversationAvatar from '@/app/components/signal/ConversationAvatar';
import KeyWave from '@/app/components/signal/KeyWave';
import SignalCode from '@/app/components/signal/SignalCode';
import Modal from '@/app/components/ui/Modal';
import PersonPicker from '@/app/components/ui/PersonPicker';
import { signalOf } from '@/crypto/envelope';
import type { Text } from '@/i18n';
import { useT } from '@/i18n/client';
import { addMember, deleteGroup, removeMember, setAdmin, setTimer } from '@/server/actions';
import type { Conversation, Person } from "@/types";

const TIMERS: [number | null, Text][] = [[null, "Never"], [3600, "After 1 hour"], [86400, "After 1 day"], [604800, "After 1 week"], [2592000, "After 30 days"]];

/** Who and what a conversation holds: its shared content, its members, its settings. */
const GroupPanel: React.FC<{ conversation: Conversation, isOpen: boolean, onClose: () => void }> = ({ conversation, isOpen, onClose }) => {
  const t = useT();
  const run = useAction();
  const { me, people, person, relations, titleOf } = useHertz();
  const [next, setNext] = useState<"add" | "look" | "leave" | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [kind, setKind] = useState<Kind | null>(null);
  const { lists, hasFailed } = useShared(conversation.id, isOpen, conversation.last_id);
  const { id, is_direct, members, admins, creator } = conversation;
  const isCreator = creator === me.id && !is_direct;
  const isAdmin = isCreator || (!is_direct && admins.includes(me.id));
  // The same rule as can_remove() in the database.
  const canRemove = (person: string) => person !== me.id && person !== creator && (isCreator || (isAdmin && !admins.includes(person)));
  const rank = (one: Person) => (one.id === creator ? 0 : admins.includes(one.id) ? 1 : 2);
  const all = members.map(person).filter((one): one is Person => !!one).sort((a, b) => (is_direct ? 0 : rank(a) - rank(b)));
  const friends = relations.filter((link) => link.state_relation === 1).flatMap((link) => [link.id_user, link.id_other_user]);
  // Friends first. The others only need to have finished their sign-up.
  const candidates = people.filter((one) => !members.includes(one.id) && one.public_key)
    .sort((a, b) => Number(friends.includes(b.id)) - Number(friends.includes(a.id)));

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
      <Modal isLively sheet isOpen={isOpen} onClose={onClose} title={titleOf(conversation)} afterLeave={() => {
        setNext(queued.current);
        queued.current = null;
        setKind(null);
      }}>
        {kind && lists ? <SharedView lists={lists} kind={kind} onKind={setKind} onLeave={onClose} /> : <>
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="panel-face"><ConversationAvatar conversation={conversation} /></span>
          {!is_direct && <p className="max-w-full break-words">{conversation.about || <span className="text-muted">{t("No description yet.")}</span>}</p>}
        </div>

        <Part title={t("Shared here")}>
          <ul className="grid grid-cols-2 gap-2">
            {KINDS.map(({ kind: one, label, icon: Icon }) => (
              <li key={one}>
                <button type="button" disabled={!lists} onClick={() => setKind(one)} className="tile flex h-full w-full items-center gap-2.5 rounded-control bg-raised p-3 text-left text-sm font-semibold">
                  <Icon size={22} aria-hidden="true" className="shrink-0 text-signal" />
                  <span className="min-w-0 flex-1 leading-tight">{t(label)}</span>
                  <span className="tabular-nums text-muted">{lists?.[one].length ?? "…"}</span>
                </button>
              </li>
            ))}
          </ul>
          {!!lists?.photos.length && (
            <button type="button" className="photo mt-2 grid w-full grid-cols-4 gap-1.5" aria-label={t("All photos")} onClick={() => setKind("photos")}>
              {lists.photos.slice(0, 4).map(({ key, file }) => <Photo key={key} file={file!} className="aspect-square rounded-control" />)}
            </button>
          )}
          <p role="status" className="mt-2 text-xs text-muted">{t(hasFailed ? "The shared content could not be loaded. Check your connection." : lists ? "Sorted on this device: the server cannot see what is shared." : "Decrypting your messages…")}</p>
        </Part>

        <Part title={is_direct ? t("Signals") : t("{count} members", { count: members.length })}>
        <p className="text-sm text-muted">{t("Each member has a signal, drawn from their key. If it changes, their key has changed.")}</p>
        <ul className="my-2 divide-y divide-line">
          {all.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
              <Avatar user={member} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-semibold">
                  <span className="truncate">{member.user_pseudo}</span>
                  {!is_direct && (member.id === creator || admins.includes(member.id)) && (
                    <span key={member.id === creator ? "owner" : "admin"} className="pop shrink-0 rounded-control bg-raised px-2 py-0.5 text-xs">{t(member.id === creator ? "Owner" : "Co-admin")}</span>
                  )}
                </p>
                <SignalCode signal={signalOf(member.public_key)} />
              </div>
              <KeyWave signal={signalOf(member.public_key)} className="h-8 w-20 text-signal" />
              {canRemove(member.id) && (
                <div className="flex w-full justify-end">
                  {isCreator && (
                    <button type="button" disabled={isLoading} className="btn btn-quiet !px-2 !text-signal"
                      aria-label={t(admins.includes(member.id) ? "Take back the role of {name}" : "Make co-admin: {name}", { name: member.user_pseudo })}
                      onClick={() => work(() => run(setAdmin(id, member.id, !admins.includes(member.id))))}>
                      {t(admins.includes(member.id) ? "Take back the role" : "Make co-admin")}
                    </button>
                  )}
                  <button type="button" aria-label={t("Remove {name}", { name: member.user_pseudo })} disabled={isLoading} className="btn btn-quiet !px-2 !text-needle"
                    onClick={() => work(() => run(removeMember(id, member.id)))}>{t("Remove")}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {isCreator && members.length > 1 && <p className="mb-4 text-sm text-muted">{t("Co-admins can add and remove members. Only you can name them or delete the group.")}</p>}
        {isAdmin && <button type="button" className="btn btn-main" onClick={() => goTo("add")}><HiUserPlus size={19} aria-hidden="true" />{t("Add a member")}</button>}
        </Part>

        <Part title={t("Settings")}>
        {isAdmin && <button type="button" className="btn mb-4 w-full border border-muted" onClick={() => goTo("look")}><HiPaintBrush size={19} aria-hidden="true" />{t("Customise the group")}</button>}
        <div>
          <label htmlFor="timer" className="mb-1.5 block text-sm font-semibold">{t("New messages disappear")}</label>
          <select id="timer" className="field" disabled={isLoading} value={conversation.ttl ?? ""}
            onChange={({ target }) => work(() => run(setTimer(id, target.value ? Number(target.value) : null)))}>
            {TIMERS.map(([seconds, label]) => <option key={label} value={seconds ?? ""}>{t(label)}</option>)}
          </select>
        </div>
        {!is_direct && <button type="button" className="btn btn-quiet mt-4 w-full !text-needle" onClick={() => goTo("leave")}>{isCreator ? <HiTrash size={19} aria-hidden="true" /> : <HiArrowRightOnRectangle size={19} aria-hidden="true" />}{t(isCreator ? "Delete conversation" : "Leave conversation")}</button>}
        </Part>
        </>}
      </Modal>

      {next === "look" && <CustomizeModal isOpen conversation={conversation} onClose={() => setNext(null)} />}

      <Modal isLively isOpen={next === "add"} onClose={() => setNext(null)} title={t("Add a member")}>
        <p className="mb-4 text-sm text-muted">{t("New members can only read the messages sent after they join.")}</p>
        <PersonPicker friends={friends} people={candidates} selected={selected} onChange={setSelected} />
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" onClick={() => setNext(null)}>{t("Cancel")}</button>
          <button type="button" className="btn btn-main" disabled={isLoading || !selected.length} onClick={() => work(async () => {
            if (await run(addMember(id, selected[0]))) setNext(null);
            setSelected([]);
          })}>{t("Add to the group")}</button>
        </div>
      </Modal>

      <Modal isLively isOpen={next === "leave"} onClose={() => setNext(null)} title={t(isCreator ? "Delete “{name}”?" : "Leave “{name}”?", { name: titleOf(conversation) })}>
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

const Part: React.FC<{ title: string, children: React.ReactNode }> = ({ title, children }) => (
  <section aria-label={title} className="border-t border-line py-5">
    <h3 className="mb-3 font-semibold">{title}</h3>
    {children}
  </section>
);

export default GroupPanel;
