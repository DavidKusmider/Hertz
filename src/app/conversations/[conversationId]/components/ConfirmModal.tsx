'use client';

import React, { useContext, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import { Dialog } from '@headlessui/react'
import { FiAlertTriangle } from 'react-icons/fi'
import Modal from '@/app/components/modals/Modal';
import Button from '@/app/components/Button';
import { deleteConversation } from '@/app/conversations/actions';
import { SocketContext } from '@/app/conversations/socketContext';

interface ConfirmModalProps {
  groupId: string;
  isCreator: boolean;
  isOpen: boolean;
  onClose: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  groupId,
  isCreator,
  isOpen,
  onClose
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const socket = useContext(SocketContext);
  const verb = isCreator ? 'Delete' : 'Leave';

  const onDelete = async () => {
    setIsLoading(true);
    const { error } = await deleteConversation(groupId);
    if (error) {
      setIsLoading(false);
      toast.error(error);
      return;
    }
    toast.success(isCreator ? 'Conversation deleted.' : 'You left the conversation.');
    socket.emit('groups_changed');
    router.push('/conversations');
    router.refresh();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="sm:flex sm:items-start">
        <div
          className="
            mx-auto
            flex
            h-12
            w-12
            flex-shrink-0
            items-center
            justify-center
            rounded-full
            bg-red-100
            sm:mx-0
            sm:h-10
            sm:w-10
          "
        >
          <FiAlertTriangle
            className="h-6 w-6 text-red-600"
            aria-hidden="true"
          />
        </div>
        <div
          className="
            mt-3
            text-center
            sm:ml-4
            sm:mt-0
            sm:text-left
          "
        >
          <Dialog.Title
            as="h3"
            className="text-base font-semibold leading-6 text-gray-900"
          >
            {verb} conversation
          </Dialog.Title>
          <div className="mt-2">
            <p className="text-sm text-gray-500">
              {isCreator
                ? 'Are you sure you want to delete this conversation for everyone? This action cannot be undone.'
                : 'Are you sure you want to leave this conversation? You will no longer see its messages.'}
            </p>
          </div>
        </div>
      </div>
      <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
        <Button
          disabled={isLoading}
          danger
          onClick={onDelete}
        >
          {verb}
        </Button>
        <Button
          disabled={isLoading}
          secondary
          onClick={onClose}
        >
          Cancel
        </Button>
      </div>
    </Modal>
  )
}

export default ConfirmModal;
