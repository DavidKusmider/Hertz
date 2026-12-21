'use client';

import React, { useState } from 'react'
import { useRouter } from 'next/navigation';
import Select from '../inputs/Select';
import Modal from './Modal';
import Button from '../Button';
import { toast } from 'react-hot-toast';
import { addFriend } from '@/app/friends/actions';
import { UserMetadata } from '@/types/databases.types';

interface FriendModalProps {
  isOpen: boolean;
  onClose: () => void;
  people: UserMetadata[];
}

const FriendModal: React.FC<FriendModalProps> = ({ isOpen, onClose, people }) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [friendId, setFriendId] = useState<string | null>(null);
  const options = people.map((person) => ({ value: person.id, label: person.user_pseudo }));

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!friendId) return;
    setIsLoading(true);
    const { error } = await addFriend(friendId);
    setIsLoading(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Friend added successfully!');
    setFriendId(null);
    onClose();
    router.refresh();
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={onSubmit}>
        <div className="space-y-12">
          <div className="border-b border-gray-900/10 pb-12">
            <h2
              className="
                text-base 
                font-semibold 
                leading-7 
                text-gray-900
              "
            >
              Add a new friend
            </h2>
            <div className="mt-10 flex flex-col gap-y-8">
              <Select
                disabled={isLoading}
                label="New friend user name"
                options={options}
                onChange={(option) => setFriendId(option?.value ?? null)}
                value={options.find((option) => option.value === friendId) ?? null}
              />
            </div>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-x-6">
          <Button
            disabled={isLoading}
            onClick={onClose}
            type="button"
            secondary
          >
            Cancel
          </Button>
          <Button disabled={isLoading || !friendId} type="submit">
            Add
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default FriendModal;
