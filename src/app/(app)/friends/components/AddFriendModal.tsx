'use client';

import React, { useState } from 'react'
import { toast } from 'react-hot-toast';
import { useAction } from '@/app/components/shell/HertzProvider';
import Modal from '@/app/components/ui/Modal';
import PersonPicker from '@/app/components/ui/PersonPicker';
import { useT } from '@/i18n/client';
import { askFriend } from '@/server/actions';
import type { Person } from '@/types';

const AddFriendModal: React.FC<{ isOpen: boolean, onClose: () => void, people: Person[] }> = ({ isOpen, onClose, people }) => {
  const t = useT();
  const run = useAction();
  const [isLoading, setIsLoading] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const close = () => {
    setSelected([]);
    onClose();
  };
  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    const result = await run(askFriend(selected[0]));
    setIsLoading(false);
    if (!result) return;
    toast.success(t(result.accepted ? "You are now friends." : "Request sent."));
    close();
  }

  return (
    <Modal isOpen={isOpen} onClose={close} title={t("Add a friend")}>
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <PersonPicker people={people} selected={selected} onChange={setSelected} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" disabled={isLoading} onClick={close}>{t("Cancel")}</button>
          <button type="submit" className="btn btn-main" disabled={isLoading || !selected.length}>{t("Send the request")}</button>
        </div>
      </form>
    </Modal>
  )
}

export default AddFriendModal;
