import {useEffect, useState, type FormEvent} from 'react';
import {X} from 'lucide-react';
import {motion, useReducedMotion} from 'motion/react';
import type {ApplicationStage, JobApplication, WorkMode} from '../types/career';
import {STAGE_ORDER} from '../utils/formatters';

interface AddApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (app: Omit<JobApplication, 'id'>) => void;
}

export function AddApplicationModal({isOpen, onClose, onSave}: AddApplicationModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const [company, setCompany] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [location, setLocation] = useState('San Francisco, CA');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  const [stage, setStage] = useState<ApplicationStage>('Saved');
  const [compensationBase, setCompensationBase] = useState('220000');
  const [compensationEquity, setCompensationEquity] = useState('100000');
  const [compensationBonus, setCompensationBonus] = useState('0');
  const [nextAction, setNextAction] = useState('Tailor resume & submit application');
  const [nextActionDate, setNextActionDate] = useState('2026-12-10');
  const [url, setUrl] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetForm = () => {
    setCompany('');
    setRoleTitle('');
    setLocation('San Francisco, CA');
    setWorkMode('Hybrid');
    setStage('Saved');
    setCompensationBase('220000');
    setCompensationEquity('100000');
    setCompensationBonus('0');
    setNextAction('Tailor resume & submit application');
    setNextActionDate('2026-12-10');
    setUrl('');
    setJobDescription('');
    setNotes('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !roleTitle.trim()) return;

    onSave({
      company: company.trim(),
      roleTitle: roleTitle.trim(),
      location: location.trim() || 'Remote',
      workMode,
      stage,
      compensationBase: Math.max(0, Number(compensationBase) || 0),
      compensationEquity: Math.max(0, Number(compensationEquity) || 0),
      compensationBonus: Math.max(0, Number(compensationBonus) || 0),
      appliedDate: new Date().toISOString().slice(0, 10),
      nextAction: nextAction.trim(),
      nextActionDate,
      url: url.trim(),
      jobDescription: jobDescription.trim(),
      notes: notes.trim(),
    });

    resetForm();
    onClose();
  };

  const inputClass =
    'w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-blue-600 dark:focus:border-blue-500';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-app-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        initial={shouldReduceMotion ? false : {opacity: 0, scale: 0.97, y: 8}}
        animate={{opacity: 1, scale: 1, y: 0}}
        transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2
            id="add-app-title"
            className="font-editorial text-xl font-medium text-zinc-950 dark:text-white"
          >
            Add Target Application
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Company
              </label>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Stripe"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Role Title
              </label>
              <input
                type="text"
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Staff Infrastructure Engineer"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Stage
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as ApplicationStage)}
                className={inputClass}
              >
                {STAGE_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Work Mode
              </label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className={inputClass}
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Base Salary ($)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={compensationBase}
                onChange={(e) => setCompensationBase(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Annual Equity ($)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={compensationEquity}
                onChange={(e) => setCompensationEquity(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Annual Bonus ($)
              </label>
              <input
                type="number"
                min={0}
                step={2500}
                value={compensationBonus}
                onChange={(e) => setCompensationBonus(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Next Action
              </label>
              <input
                type="text"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Target Date
              </label>
              <input
                type="date"
                value={nextActionDate}
                onChange={(e) => setNextActionDate(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Job Description (used for role-fit scoring &amp; AI tailoring)
            </label>
            <textarea
              rows={4}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the core responsibilities and qualifications..."
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Posting URL (optional)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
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
              Save Application
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
