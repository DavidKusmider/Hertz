'use client';

import React, { Fragment } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { HiXMark } from 'react-icons/hi2'
import { useT } from '@/i18n/client'

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  /** A sheet slides in from the right and fills the height. */
  sheet?: boolean;
  afterLeave?: () => void;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, sheet, afterLeave, children }) => {
  const t = useT();
  const hidden = sheet ? 'translate-x-full' : 'opacity-0 translate-y-3';
  const shown = sheet ? 'translate-x-0' : 'opacity-100 translate-y-0';

  return (
    <Transition.Root show={isOpen} as={Fragment} afterLeave={afterLeave}>
      <Dialog className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="duration-200" enterFrom="opacity-0" enterTo="opacity-100"
          leave="duration-150" leaveFrom="opacity-100" leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-veil transition-opacity" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto overflow-x-hidden">
          <div className={sheet ? 'flex min-h-full justify-end' : 'flex min-h-full items-end justify-center sm:items-center sm:p-4'}>
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200" enterFrom={hidden} enterTo={shown}
              leave="ease-in duration-150" leaveFrom={shown} leaveTo={hidden}
            >
              <Dialog.Panel className={`flex w-full flex-col bg-surface p-5 text-ink shadow-float transition ${
                sheet ? 'max-w-sm' : 'max-h-[92dvh] max-w-md overflow-y-auto rounded-t-panel sm:rounded-panel'
              }`}>
                <div className="mb-4 flex items-start justify-between gap-4">
                  <Dialog.Title className="display pt-2 text-xl">{title}</Dialog.Title>
                  <button type="button" aria-label={t("Close")} className="icon-btn -mr-2" onClick={onClose}>
                    <HiXMark size={24} aria-hidden="true" />
                  </button>
                </div>
                {children}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  )
}

export default Modal;
