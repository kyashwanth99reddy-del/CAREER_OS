import {
  CheckCircle2,
  Clock,
  Bookmark,
  MessageSquare,
  Archive,
} from 'lucide-react';
import type {ApplicationStage} from '../types/career';

interface StageIndicatorProps {
  stage: ApplicationStage;
}

export function StageIndicator({stage}: StageIndicatorProps) {
  switch (stage) {
    case 'Offer':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Offer</span>
        </span>
      );
    case 'Interviewing':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap">
          <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Interviewing</span>
        </span>
      );
    case 'Applied':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Applied</span>
        </span>
      );
    case 'Saved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
          <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Saved</span>
        </span>
      );
    case 'Archived':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap">
          <Archive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Archived</span>
        </span>
      );
  }
}
