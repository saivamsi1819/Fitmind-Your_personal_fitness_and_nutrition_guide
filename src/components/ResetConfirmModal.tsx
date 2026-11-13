import React from 'react';
import { RotateCcw, AlertTriangle, X } from 'lucide-react';

interface ResetConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (clearProfileToo: boolean) => void;
}

export const ResetConfirmModal: React.FC<ResetConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
}) => {
  const [clearProfile, setClearProfile] = React.useState(true);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19211c]/40 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 shadow-xl text-[#19211c]">
        <div className="flex items-center justify-between border-b border-[#f4efe4] pb-3">
          <div className="flex items-center space-x-2 text-[#ad5733]">
            <AlertTriangle className="h-4 w-4" />
            <h3 className="font-serif-editorial text-xl font-bold text-[#19211c]">
              Reset Current Session
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[#838e85] hover:bg-[#f4efe4] hover:text-[#19211c] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-xs text-[#576159] leading-relaxed">
          This will wipe your active conversation history with FitMind.
          Your data is strictly session-bound and will be erased from local memory.
        </p>

        <div className="mt-4 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3">
          <label className="flex items-center space-x-2.5 text-xs text-[#19211c] cursor-pointer">
            <input
              type="checkbox"
              checked={clearProfile}
              onChange={(e) => setClearProfile(e.target.checked)}
              className="h-4 w-4 rounded border-[#d9d0bf] text-[#1f4d36] focus:ring-[#1f4d36]"
            />
            <span>Also reset temporary Fitness Profile & documents</span>
          </label>
        </div>

        <div className="mt-6 flex items-center justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#d9d0bf] px-4 py-2 text-xs font-medium text-[#576159] hover:bg-[#f4efe4] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(clearProfile);
              onClose();
            }}
            className="flex items-center space-x-1.5 rounded-full bg-[#ad5733] px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#8f4325] transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Confirm Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
