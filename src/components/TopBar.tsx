import {Menu, Plus} from 'lucide-react';
import type {WorkspaceSection} from '../types/career';

interface TopBarProps {
  activeSection: WorkspaceSection;
  onOpenMobileMenu: () => void;
  onOpenAddApplication: () => void;
}

const SECTION_LABELS: Record<WorkspaceSection, string> = {
  overview: 'Overview',
  pipeline: 'Pipeline',
  resume: 'Resume Studio',
  interview: 'Interview Lab',
  roadmap: 'Roadmap & Comp',
};

export function TopBar({
  activeSection,
  onOpenMobileMenu,
  onOpenAddApplication,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#070B16]/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90 px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-md focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm whitespace-nowrap min-w-0">
          <span className="text-slate-400 dark:text-slate-500 font-medium">CareerOS</span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            /
          </span>
          <h1 className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
            {SECTION_LABELS[activeSection]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenAddApplication}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 focus-visible:outline-offset-2"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Add Application</span>
        </button>
      </div>
    </header>
  );
}
