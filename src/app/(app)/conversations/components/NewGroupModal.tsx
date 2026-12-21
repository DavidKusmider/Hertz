'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAction, useHertz } from '@/app/components/shell/HertzProvider';
import Modal from '@/app/components/ui/Modal';
import PersonPicker from '@/app/components/ui/PersonPicker';
import { useT } from '@/i18n/client';
import { createGroup, openDirect } from '@/server/actions';

/** One friend: a direct conversation. Several friends, or a name: a group. */
const NewGroupModal: React.FC<{ isOpen: boolean, onClose: () => void }> = ({ isOpen, onClose }) => {
  const t = useT();
  const router = useRouter();
  const run = useAction();
  const { me, people, relations, reload } = useHertz();
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const friends = people.filter((person) => relations.some((link) =>
    link.state_relation === 1 && [link.id_user, link.id_other_user].includes(person.id) && person.id !== me.id));
  const isGroup = selected.length > 1 || !!name.trim();

  const close = () => {
    setSelected([]);
    setName('');
    onClose();
  }
  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    const result = await run(isGroup ? createGroup(name, selected) : openDirect(selected[0]));
    if (result) {
      await reload();
      close();
      router.push(`/conversations/${result.id}`);
    }
    setIsLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={close} title={t("New conversation")}>
      {friends.length ? (
        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          <PersonPicker multiple people={friends} selected={selected} onChange={setSelected} />
          <div>
            <label htmlFor="group-name" className="mb-1.5 block text-sm font-semibold">{t("Group name")}</label>
            <input id="group-name" className="field" autoComplete="off" required={selected.length > 1} maxLength={80} value={name}
              aria-describedby="group-hint" onChange={(event) => setName(event.target.value)} />
            <p id="group-hint" className="mt-1.5 text-sm text-muted">{t("Only needed for a group. Leave it empty to write to one friend.")}</p>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-quiet" disabled={isLoading} onClick={close}>{t("Cancel")}</button>
            <button type="submit" className="btn btn-main" disabled={isLoading || !selected.length || (selected.length > 1 && !name.trim())}>
              {isGroup ? t("Create group") : t("Start chatting")}
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="mb-5 text-muted">{t("You can write to people who accepted your friend request.")}</p>
          <Link href="/friends" className="btn btn-main self-end" onClick={close}>{t("Find friends")}</Link>
        </>
      )}
    </Modal>
  );
};

export default NewGroupModal;
