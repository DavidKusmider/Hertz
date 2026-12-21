'use client';

import React, { useState } from 'react'
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import Modal from '@/app/components/ui/Modal';
import PersonPicker from '@/app/components/ui/PersonPicker';
import { UserMetadata } from '@/types/databases.types';
import { addFriend } from '../actions';

interface AddFriendModalProps {
  isOpen: boolean;
  onClose: () => void;
  people: UserMetadata[];
}

const AddFriendModal: React.FC<AddFriendModalProps> = ({ isOpen, onClose, people }) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const close = () => {
    setSelected([]);
    onClose();
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    const { error } = await addFriend(selected[0]);
    setIsLoading(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Friend added.');
    close();
    router.refresh();
  }

  return (
    <Modal isOpen={isOpen} onClose={close} title="Add a friend">
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <PersonPicker people={people} selected={selected} onChange={setSelected} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" disabled={isLoading} onClick={close}>Cancel</button>
          <button type="submit" className="btn btn-main" disabled={isLoading || !selected.length}>Add friend</button>
        </div>
      </form>
    </Modal>
  )
}

export default AddFriendModal;
