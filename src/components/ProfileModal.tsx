import {useEffect, useState, type FormEvent} from 'react';
import {X} from 'lucide-react';
import {motion, useReducedMotion} from 'motion/react';
import type {ResumeProfile} from '../types/career';

interface ProfileModalProps {
  isOpen: boolean;
  profile: ResumeProfile;
  onClose: () => void;
  onSave: (updates: Partial<ResumeProfile>) => void;
  onResetWorkspace: () => void;
}

export function ProfileModal({
  isOpen,
  profile,
  onClose,
  onSave,
  onResetWorkspace,
}: ProfileModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const [fullName, setFullName] = useState(profile.fullName);
  const [currentTitle, setCurrentTitle] = useState(profile.currentTitle);
  const [targetRole, setTargetRole] = useState(profile.targetRole);
  const [location, setLocation] = useState(profile.location);

  useEffect(() => {
    if (isOpen) {
      setFullName(profile.fullName);
      setCurrentTitle(profile.currentTitle);
      setTargetRole(profile.targetRole);
      setLocation(profile.location);
    }
  }, [isOpen, profile]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      fullName: fullName.trim() || profile.fullName,
      currentTitle: currentTitle.trim() || profile.currentTitle,
      targetRole: targetRole.trim() || profile.targetRole,
      location: location.trim() || profile.location,
    });
    onClose();
  };

  const inputClass =
    'w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-blue-600 dark:focus:border-blue-500';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        initial={shouldReduceMotion ? false : {opacity: 0, scale: 0.97, y: 8}}
        animate={{opacity: 1, scale: 1, y: 0}}
        transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 rounded-lg w-full max-w-lg overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2
            id="profile-modal-title"
            className="font-editorial text-xl font-medium text-zinc-950 dark:text-white"
          >
            Career Profile &amp; Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-zinc-400 hover:text-zinc-950 dark:hover:text-white rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Current Title
            </label>
            <input
              type="text"
              required
              value={currentTitle}
              onChange={(e) => setCurrentTitle(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Target Next Role
            </label>
            <input
              type="text"
              required
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onResetWorkspace();
                onClose();
              }}
              className="text-xs font-medium text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 whitespace-nowrap"
            >
              Reset Demo Workspace
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white rounded-md transition-colors whitespace-nowrap"
              >
                Save Profile
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
