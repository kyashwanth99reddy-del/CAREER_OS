import {useState} from 'react';
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Mic,
  Compass,
  Settings,
  Search,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import type {ResumeProfile, WorkspaceSection} from '../types/career';
import {USER_AVATAR_PATH} from '../data/initialCareerData';
import {Tooltip} from './Tooltip';
import {CareerOsLogo} from './CareerOsLogo';

interface SidebarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  profile: ResumeProfile;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenCommandPalette: () => void;
  onEditProfile: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: WorkspaceSection;
  index: string;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  {id: 'overview', index: '01', label: 'Overview', icon: LayoutDashboard},
  {id: 'pipeline', index: '02', label: 'Pipeline', icon: Briefcase},
  {id: 'resume', index: '03', label: 'Resume Studio', icon: FileText},
  {id: 'interview', index: '04', label: 'Interview Lab', icon: Mic},
  {id: 'roadmap', index: '05', label: 'Roadmap & Comp', icon: Compass},
];

export function Sidebar({
  activeSection,
  onSelectSection,
  profile,
  theme,
  onToggleTheme,
  onOpenCommandPalette,
  onEditProfile,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const initials = profile.fullName
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const renderSidebarInner = (isCollapsed: boolean) => (
    <div
      className={`flex h-full flex-col justify-between bg-[#FFFFFF] dark:bg-[#0D0D10] border-r border-zinc-200 dark:border-zinc-800/90 py-5 transition-all duration-200 ${
        isCollapsed ? 'px-3' : 'px-4'
      }`}
    >
      <div>
        <div
          className={`flex items-center pb-5 border-b border-zinc-200/80 dark:border-zinc-800/80 mb-4 ${
            isCollapsed ? 'justify-center' : 'justify-between px-1'
          }`}
        >
          {!isCollapsed && (
            <button
              type="button"
              onClick={() => {
                onSelectSection('overview');
                onCloseMobile();
              }}
              className="flex items-center gap-2.5 text-left font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
            >
              <CareerOsLogo className="h-6 w-6 shrink-0" />
              <span className="font-editorial text-xl font-medium tracking-tight">
                CareerOS
              </span>
            </button>
          )}

          {isCollapsed && (
            <button
              type="button"
              onClick={() => onSelectSection('overview')}
              aria-label="CareerOS Overview"
              className="focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
            >
              <CareerOsLogo className="h-7 w-7" />
            </button>
          )}

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-md"
          >
            <X className="h-4 w-4" />
          </button>

          {!isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden lg:inline-flex p-1.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/80 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {isCollapsed && (
          <div className="hidden lg:flex justify-center mb-3">
            <Tooltip label="Expand sidebar" side="right">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/80 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </Tooltip>
          </div>
        )}

        {/* Quick Command Launcher */}
        {isCollapsed ? (
          <div className="mb-4 flex justify-center">
            <Tooltip label="Quick Command (⌘K)" side="right">
              <button
                type="button"
                onClick={onOpenCommandPalette}
                aria-label="Open command palette"
                className="p-2.5 text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-blue-600/40 hover:text-zinc-900 dark:hover:text-white rounded-md transition-colors"
              >
                <Search className="h-4 w-4" />
              </button>
            </Tooltip>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onOpenCommandPalette();
              onCloseMobile();
            }}
            className="w-full mb-5 flex items-center justify-between gap-2 px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400 bg-[#F6F5F1] dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Quick Command</span>
            </span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
              ⌘K
            </kbd>
          </button>
        )}

        <nav aria-label="Workspace navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            const navBtn = (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                aria-label={item.label}
                className={`w-full flex items-center ${
                  isCollapsed ? 'justify-center px-2.5' : 'justify-between px-3'
                } py-2.5 text-sm rounded-md transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium'
                }`}
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-blue-400 dark:text-blue-600' : ''
                    }`}
                    aria-hidden="true"
                  />
                  {!isCollapsed && <span>{item.label}</span>}
                </span>
                {!isCollapsed && (
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      isActive
                        ? 'text-zinc-400 dark:text-zinc-500'
                        : 'text-zinc-400 dark:text-zinc-600'
                    }`}
                  >
                    {item.index}
                  </span>
                )}
              </button>
            );

            return isCollapsed ? (
              <div key={item.id} className="flex justify-center">
                <Tooltip label={`${item.index}. ${item.label}`} side="right">
                  {navBtn}
                </Tooltip>
              </div>
            ) : (
              navBtn
            );
          })}
        </nav>
      </div>

      <div className="border-t border-zinc-200 dark:border-zinc-800/90 pt-4 space-y-3">
        <div
          className={`flex items-center ${
            isCollapsed ? 'justify-center' : 'gap-3 px-1'
          }`}
        >
          <div className="h-9 w-9 shrink-0 rounded-md overflow-hidden bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-xs font-semibold text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
            {!avatarFailed ? (
              <img
                src={USER_AVATAR_PATH}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{initials || 'CO'}</span>
            )}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                {profile.fullName}
              </p>
              <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                {profile.currentTitle}
              </p>
            </div>
          )}
        </div>

        {!isCollapsed && (
          <p className="px-1 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
            Target · {profile.targetRole}
          </p>
        )}

        <div
          className={`flex items-center gap-2 ${
            isCollapsed ? 'flex-col' : 'px-1 pt-1'
          }`}
        >
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Daylight theme' : 'Switch to Obsidian theme'}
            title={theme === 'dark' ? 'Switch to Daylight theme' : 'Switch to Obsidian theme'}
            className={`${
              isCollapsed ? 'w-full justify-center p-2' : 'flex-1 justify-center px-2.5 py-1.5'
            } inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-[#F6F5F1] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-md transition-colors whitespace-nowrap`}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                {!isCollapsed && <span>Paper</span>}
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                {!isCollapsed && <span>Obsidian</span>}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onEditProfile}
            aria-label="Edit career profile"
            title="Edit career profile"
            className={`${
              isCollapsed ? 'w-full justify-center p-2' : 'px-2.5 py-1.5'
            } inline-flex items-center justify-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-[#F6F5F1] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-md transition-colors whitespace-nowrap`}
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            {!isCollapsed && <span>Profile</span>}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarInner(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full">
            {renderSidebarInner(false)}
          </aside>
        </div>
      )}
    </>
  );
}
