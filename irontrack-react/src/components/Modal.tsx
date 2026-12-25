import { ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  onClose: () => void;
  className?: string;
  children: ReactNode;
}

export function Modal({ onClose, className = '', children }: ModalProps) {
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className={`modal-sheet w-full sm:max-w-md bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
