import React from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, onDismiss }) => {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="dz-toast fixed right-4 bottom-5 z-[80] flex max-w-sm items-start gap-3 rounded-[14px] border border-[#DFC078]/45 bg-[#16120E]/96 px-4 py-3.5 text-sm text-[#FAF8F2] shadow-xl backdrop-blur-lg sm:right-6 sm:bottom-6"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E2C47D]" />
      <p className="flex-1 leading-snug text-[#EDE5D6]">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Cerrar aviso"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#C7BCA9] transition-colors hover:bg-[#F7F3EA]/10 hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
