'use client';

import { useContext, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import Avatar from '@/app/components/signal/Avatar';
import KeyWave from '@/app/components/signal/KeyWave';
import Modal from '@/app/components/ui/Modal';
import { deleteConversation } from '@/app/conversations/actions';
import { SocketContext } from '@/app/conversations/socketContext';
import { Group, UserMetadata } from "@/types/databases.types";
import { keyCode } from '@/utils/wave';

interface GroupPanelProps {
  group: Group;
  members: UserMetadata[];
  isCreator: boolean;
  isOpen: boolean;
  onClose: () => void;
}

/** Members and their signals, and the way out of the group. */
const GroupPanel: React.FC<GroupPanelProps> = ({ group, members, isCreator, isOpen, onClose }) => {
  const router = useRouter();
  const socket = useContext(SocketContext);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const verb = isCreator ? 'Delete' : 'Leave';

  // One dialog at a time: the confirmation opens once the panel is closed.
  const confirmNext = useRef(false);
  const askConfirmation = () => {
    confirmNext.current = true;
    onClose();
  };
  const afterClose = () => {
    if (confirmNext.current) setIsConfirming(true);
    confirmNext.current = false;
  };

  const confirm = async () => {
    setIsLoading(true);
    const { error } = await deleteConversation(group.id);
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
    <>
      <Modal sheet isOpen={isOpen} onClose={onClose} afterLeave={afterClose} title={group.group_name}>
        <p className="text-sm text-muted">Each member has a signal, drawn from their key. If it changes, their key has changed.</p>
        <ul className="my-4 flex-1 divide-y divide-line">
          {members.map((member) => (
            <li key={member.id} className="flex items-center gap-3 py-3">
              <Avatar user={member} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{member.user_pseudo}</p>
                <p className="text-sm tabular-nums text-muted">{member.signal ? keyCode(member.signal) : 'No key yet'}</p>
              </div>
              <KeyWave signal={member.signal} className="h-8 w-20 text-signal" />
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-quiet !text-needle" onClick={askConfirmation}>{verb} conversation</button>
      </Modal>

      <Modal isOpen={isConfirming} onClose={() => setIsConfirming(false)} title={`${verb} “${group.group_name}”?`}>
        <p className="mb-6 text-muted">
          {isCreator
            ? 'The group and all its messages are deleted for everyone. This cannot be undone.'
            : 'You will no longer see its messages.'}
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" disabled={isLoading} onClick={() => setIsConfirming(false)}>Cancel</button>
          <button type="button" className="btn btn-danger" disabled={isLoading} onClick={confirm}>{verb}</button>
        </div>
      </Modal>
    </>
  )
}

export default GroupPanel;
