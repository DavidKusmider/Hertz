'use client';

import React, { Fragment } from 'react'
import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react'
import { HiXMark } from 'react-icons/hi2'
import { useT } from '@/i18n/client'

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  /** A sheet slides in from the right and fills the height. */
  sheet?: boolean;
  /** Room for a photo. */
  wide?: boolean;
  /** Every button inside moves, not only the main ones (motion.css). */
  isLively?: boolean;
  afterLeave?: () => void;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, sheet, wide, isLively, afterLeave, children }) => {
  const t = useT();
  const hidden = sheet ? 'translate-x-full' : 'opacity-0 translate-y-3';
  const shown = sheet ? 'translate-x-0' : 'opacity-100 translate-y-0';

  return (
    <Transition show={isOpen} as={Fragment} afterLeave={afterLeave}>
      <Dialog className="relative z-50" onClose={onClose}>
        <TransitionChild
          as={Fragment}
          enter="duration-200" enterFrom="opacity-0" enterTo="opacity-100"
          leave="duration-150" leaveFrom="opacity-100" leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-veil transition-opacity" />
        </TransitionChild>

        <div className="fixed inset-0 overflow-y-auto overflow-x-hidden">
          <div className={sheet ? 'flex min-h-full justify-end' : 'flex min-h-full items-end justify-center sm:items-center sm:p-4'}>
            <TransitionChild
              as={Fragment}
              enter="ease-out duration-200" enterFrom={hidden} enterTo={shown}
              leave="ease-in duration-150" leaveFrom={shown} leaveTo={hidden}
            >
              <DialogPanel className={`${isLively ? 'is-lively ' : ''}flex w-full flex-col bg-surface p-5 text-ink shadow-float transition ${
                sheet ? 'max-w-md' : `max-h-[92dvh] ${wide ? 'max-w-3xl' : 'max-w-md'} overflow-y-auto rounded-t-panel sm:rounded-panel`
              }`}>
                <div className="mb-4 flex items-start justify-between gap-4">
                  <DialogTitle className="display min-w-0 pt-2 text-xl">{title}</DialogTitle>
                  <button type="button" aria-label={t("Close")} className="icon-btn -mr-2" onClick={onClose}>
                    <HiXMark size={24} aria-hidden="true" />
                  </button>
                </div>
                {children}
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </Transition>
  )
}

export default Modal;
