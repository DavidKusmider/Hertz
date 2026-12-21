'use client';

import React, { useContext, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FieldValues, SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import Input from "../inputs/Input";
import Modal from './Modal';
import Button from '../Button';
import { createGroup } from '@/app/conversations/actions';
import { SocketContext } from "@/app/conversations/socketContext";
import { UserMetadata } from "@/types/databases.types"

interface GroupChatModalProps {
  isOpen: boolean,
  onClose: () => void,
  people: UserMetadata[],
}

const GroupChatModal: React.FC<GroupChatModalProps> = ({ isOpen, onClose, people }) => {
  const router = useRouter();
  const socket = useContext(SocketContext);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FieldValues>();

  const searchResults = people.filter((person) =>
    person.user_pseudo.toLowerCase().includes(search.trim().toLowerCase())
  );

  const closeModal = () => {
    setSelected([]);
    setSearch('');
    reset();
    onClose();
  }

  const onSubmit: SubmitHandler<FieldValues> = async (data) => {
    setIsLoading(true);
    const { error } = await createGroup(data.name, selected);
    setIsLoading(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Group created successfully!');
    socket.emit('groups_changed');
    closeModal();
    router.refresh();
  };

  const toggle = (id: string) =>
    setSelected((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));

  return (
    <Modal isOpen={isOpen} onClose={closeModal}>
      <form onSubmit={handleSubmit(onSubmit)}>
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
              Create a group chat
            </h2>
            <p className="mt-1 text-sm leading-6 text-gray-600">
              Choose the people to add. You are added automatically.
            </p>
            <div className="mt-10 flex flex-col gap-y-8">
              <Input
                disabled={isLoading}
                label="Name"
                id="name"
                errors={errors}
                required
                register={register}
                placeholder="Enter the group name"
              />
              <Input
                disabled={isLoading}
                label="Search people"
                id="searchPeople"
                errors={errors}
                register={register}
                onChange={(event) => setSearch(event.target.value)}
              />
              {searchResults.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-gray-900">Search results:</h3>
                  <ul className="mt-2 divide-y divide-gray-200">
                    {searchResults.map((user) => (
                      <li key={user.id} className="flex items-center py-2">
                        <input
                          className="mr-2 rounded border-gray-300 w-5 h-5 checked:bg-blue-600 checked:border-transparent focus:outline-none"
                          type="checkbox"
                          name="usersChecked"
                          id={`member-${user.id}`}
                            value={user.id}
                          onChange={() => toggle(user.id)}
                          checked={selected.includes(user.id)}
                        />
                        <label htmlFor={`member-${user.id}`} className="text-sm font-medium text-gray-900">{user.user_pseudo}</label>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-x-6">
          <Button
            disabled={isLoading}
            onClick={closeModal}
            type="button"
            secondary
          >
            Cancel
          </Button>
          <Button disabled={isLoading || selected.length === 0} type="submit">
            Create
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default GroupChatModal;

