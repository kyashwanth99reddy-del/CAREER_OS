import {useEffect, useRef, useState} from 'react';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import type {ResumeProfile, WorkspaceSection} from '../types/career';
import type {OsNotification} from '../utils/careerMetrics';

interface TopBarProps {
  activeSection: WorkspaceSection;
  profile: ResumeProfile;
  theme: 'dark' | 'light';
  notifications: OsNotification[];
  readNotificationIds: string[];
  onMarkAllRead: () => void;
  onSelectNotification: (notif: OsNotification) => void;
  onToggleTheme: () => void;
  onOpenCommandPalette: () => void;
  onOpenProfileModal: () => void;
  onResetWorkspace: () => void;
  onOpenMobileMenu: () => void;
  onOpenAddApplication: () => void;
}

const SECTION_LABELS: Record<WorkspaceSection, {index: string; title: string}> = {
  overview: {index: '01', title: 'Overview'},
  pipeline: {index: '02', title: 'Pipeline'},
  resume: {index: '03', title: 'Resume Studio'},
  interview: {index: '04', title: 'Interview Lab'},
  roadmap: {index: '05', title: 'Roadmap & Compensation'},
};

export function TopBar({
  activeSection,
  profile,
  theme,
  notifications,
  readNotificationIds,
  onMarkAllRead,
  onSelectNotification,
  onToggleTheme,
  onOpenCommandPalette,
  onOpenProfileModal,
  onResetWorkspace,
  onOpenMobileMenu,
  onOpenAddApplication,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(
    (n) => !readNotificationIds.includes(n.id)
  ).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const initials = profile.fullName
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const meta = SECTION_LABELS[activeSection];

  return (
    <header className="sticky top-0 z-30 bg-[#F6F5F1]/90 dark:bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/90 px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white rounded-md"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 text-sm whitespace-nowrap min-w-0">
          <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
            {meta.index}
          </span>
          <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-zinc-950 dark:text-zinc-100 truncate">
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Open search and command palette"
          className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 text-xs text-zinc-600 dark:text-zinc-400 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 hover:text-zinc-950 dark:hover:text-zinc-100 rounded-md transition-colors whitespace-nowrap"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Search</span>
          <kbd className="font-mono text-[10px] text-zinc-400">⌘K</kbd>
        </button>

        {/* Notifications Popover */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setMenuOpen(false);
            }}
            aria-label="Open notifications"
            aria-expanded={notifOpen}
            className="relative p-2 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-800/80 rounded-md transition-colors"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-sm bg-blue-600 dark:bg-blue-500 text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-2xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-950 dark:text-white">
                  Upcoming Deadlines &amp; Alerts
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <CheckCheck className="h-3 w-3" aria-hidden="true" />
                    <span>Mark read</span>
                  </button>
                )}
              </div>

              <div className="divide-y divide-zinc-200 dark:divide-zinc-800 max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="p-5 text-center text-xs text-zinc-500 dark:text-zinc-400">
                    All caught up. No pending alerts.
                  </p>
                ) : (
                  notifications.map((notif) => {
                    const isRead = readNotificationIds.includes(notif.id);
                    return (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => {
                          onSelectNotification(notif);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors ${
                          isRead ? 'opacity-60' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                            {notif.title}
                          </span>
                          <span
                            className={`text-[11px] font-mono tabular-nums shrink-0 ${
                              notif.urgency === 'high'
                                ? 'text-amber-600 dark:text-amber-400 font-semibold'
                                : 'text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            {notif.dateLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {notif.subtitle}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu Dropdown */}
        <div ref={menuRef} className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => {
              setMenuOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-label="Open profile menu"
            aria-expanded={menuOpen}
            className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/80 rounded-md transition-colors"
          >
            <span className="h-6 w-6 rounded-sm bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-[10px] font-bold">
              {initials || 'CO'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-2xl py-1.5 z-50">
              <div className="px-3.5 py-2 border-b border-zinc-200 dark:border-zinc-800">
                <p className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                  {profile.fullName}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {profile.currentTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenProfileModal();
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 flex items-center gap-2.5"
              >
                <Settings className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                <span>Profile &amp; Settings</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleTheme();
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 flex items-center gap-2.5"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    <span>Switch to Swiss Paper</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                    <span>Switch to Obsidian</span>
                  </>
                )}
              </button>
              <div className="my-1 border-t border-zinc-200 dark:border-zinc-800" />
              <button
                type="button"
                onClick={() => {
                  onResetWorkspace();
                  setMenuOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center gap-2.5"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Demo Workspace</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAddApplication}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Add Application</span>
        </button>
      </div>
    </header>
  );
}
