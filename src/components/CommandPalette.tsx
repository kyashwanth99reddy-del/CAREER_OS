import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Briefcase,
  Compass,
  FileText,
  LayoutDashboard,
  Mic,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react';
import type {JobApplication, WorkspaceSection} from '../types/career';
import {formatCurrencyCompact, getTotalCompensation} from '../utils/formatters';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  icon: typeof LayoutDashboard;
  onExecute: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  applications: JobApplication[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigate: (section: WorkspaceSection) => void;
  onInspectApplication: (appId: string) => void;
  onStartResumeTailor: (appId: string) => void;
  onStartInterviewPrep: (appId: string) => void;
  onOpenAddModal: () => void;
}

export function CommandPalette({
  isOpen,
  onClose,
  applications,
  theme,
  onToggleTheme,
  onNavigate,
  onInspectApplication,
  onStartResumeTailor,
  onStartInterviewPrep,
  onOpenAddModal,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const baseCommands: CommandItem[] = [
      {
        id: 'nav-overview',
        group: 'Workspace',
        label: 'Go to Overview',
        hint: 'Command center',
        icon: LayoutDashboard,
        onExecute: () => onNavigate('overview'),
      },
      {
        id: 'nav-pipeline',
        group: 'Workspace',
        label: 'Go to Pipeline',
        hint: 'Application ledger & role fit',
        icon: Briefcase,
        onExecute: () => onNavigate('pipeline'),
      },
      {
        id: 'nav-resume',
        group: 'Workspace',
        label: 'Go to Resume Studio',
        hint: 'Tailor experience bullets',
        icon: FileText,
        onExecute: () => onNavigate('resume'),
      },
      {
        id: 'nav-interview',
        group: 'Workspace',
        label: 'Go to Interview Lab',
        hint: 'Briefings & mock coaching',
        icon: Mic,
        onExecute: () => onNavigate('interview'),
      },
      {
        id: 'nav-roadmap',
        group: 'Workspace',
        label: 'Go to Roadmap & Comp',
        hint: 'Milestones & offer benchmark',
        icon: Compass,
        onExecute: () => onNavigate('roadmap'),
      },
      {
        id: 'act-add',
        group: 'Actions',
        label: 'Add Target Application',
        hint: 'Create new role entry',
        icon: Plus,
        onExecute: onOpenAddModal,
      },
      {
        id: 'act-theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Switch to Daylight Theme' : 'Switch to Obsidian Theme',
        hint: 'Appearance',
        icon: theme === 'dark' ? Sun : Moon,
        onExecute: onToggleTheme,
      },
    ];

    const roleCommands: CommandItem[] = applications.flatMap((app) => [
      {
        id: `inspect-${app.id}`,
        group: 'Roles',
        label: `${app.company} — ${app.roleTitle}`,
        hint: `${app.stage} · ${formatCurrencyCompact(getTotalCompensation(app))}`,
        icon: Briefcase,
        onExecute: () => onInspectApplication(app.id),
      },
      {
        id: `tailor-${app.id}`,
        group: 'AI Workflows',
        label: `Tailor Resume for ${app.company}`,
        hint: app.roleTitle,
        icon: FileText,
        onExecute: () => onStartResumeTailor(app.id),
      },
      {
        id: `prep-${app.id}`,
        group: 'AI Workflows',
        label: `Interview Prep for ${app.company}`,
        hint: app.roleTitle,
        icon: Mic,
        onExecute: () => onStartInterviewPrep(app.id),
      },
    ]);

    return [...baseCommands, ...roleCommands];
  }, [
    applications,
    theme,
    onNavigate,
    onInspectApplication,
    onStartResumeTailor,
    onStartInterviewPrep,
    onOpenAddModal,
    onToggleTheme,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 10);
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onExecute();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, filtered, activeIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CareerOS Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, role, or AI action..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
          />
          <kbd className="text-[11px] font-mono text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching commands or roles found.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.onExecute();
                    onClose();
                  }}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-900 dark:text-blue-100'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isSelected
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{item.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.group} · {item.hint}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className={`h-3.5 w-3.5 shrink-0 transition-opacity ${
                      isSelected ? 'opacity-100 text-blue-600 dark:text-blue-400' : 'opacity-0'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
