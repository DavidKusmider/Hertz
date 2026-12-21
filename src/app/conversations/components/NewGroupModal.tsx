'use client';

import React, { useContext, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import Modal from '@/app/components/ui/Modal';
import PersonPicker from '@/app/components/ui/PersonPicker';
import { UserMetadata } from "@/types/databases.types"
import { createGroup } from '../actions';
import { SocketContext } from "../socketContext";

interface NewGroupModalProps {
  isOpen: boolean,
  onClose: () => void,
  people: UserMetadata[],
}

const NewGroupModal: React.FC<NewGroupModalProps> = ({ isOpen, onClose, people }) => {
  const router = useRouter();
  const socket = useContext(SocketContext);
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  const close = () => {
    setSelected([]);
    setName('');
    onClose();
  }

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    const { error } = await createGroup(name, selected);
    setIsLoading(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Group created.');
    socket.emit('groups_changed');
    close();
    router.refresh();
  };

  return (
    <Modal isOpen={isOpen} onClose={close} title="New group">
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <div>
          <label htmlFor="group-name" className="mb-1.5 block text-sm font-semibold">Group name</label>
          <input
            id="group-name"
            className="field"
            autoComplete="off"
            required
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <PersonPicker multiple people={people} selected={selected} onChange={setSelected} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" disabled={isLoading} onClick={close}>Cancel</button>
          <button type="submit" className="btn btn-main" disabled={isLoading || !name.trim() || !selected.length}>
            Create group
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default NewGroupModal;
