import {useCallback, useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  INITIAL_ACTIONS,
  INITIAL_APPLICATIONS,
  INITIAL_RESUME_PROFILE,
  INITIAL_ROADMAP,
} from './data/initialCareerData';
import type {
  ActionItem,
  ApplicationStage,
  JobApplication,
  ResumeProfile,
  RoadmapState,
  WorkspaceSection,
} from './types/career';
import {buildNotifications, type OsNotification} from './utils/careerMetrics';
import {Sidebar} from './components/Sidebar';
import {TopBar} from './components/TopBar';
import {OverviewView} from './components/OverviewView';
import {PipelineView} from './components/PipelineView';
import {ResumeStudioView} from './components/ResumeStudioView';
import {InterviewLabView} from './components/InterviewLabView';
import {RoadmapView} from './components/RoadmapView';
import {AddApplicationModal} from './components/AddApplicationModal';
import {ProfileModal} from './components/ProfileModal';
import {CommandPalette} from './components/CommandPalette';
import {ToastContainer, type ToastMessage} from './components/ToastContainer';
import {CareerOsLogo} from './components/CareerOsLogo';

const STORAGE_KEY = 'careeros_workspace_v1';
const THEME_KEY = 'careeros_theme_v1';
const SIDEBAR_KEY = 'careeros_sidebar_collapsed_v1';
const PRACTICE_KEY = 'careeros_practiced_count_v1';

interface PersistedWorkspace {
  profile: ResumeProfile;
  applications: JobApplication[];
  actions: ActionItem[];
  roadmap: RoadmapState;
}

function loadWorkspace(): PersistedWorkspace {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
      if (parsed.profile && Array.isArray(parsed.applications)) {
        const safeProfile: ResumeProfile = {
          ...INITIAL_RESUME_PROFILE,
          ...parsed.profile,
          skills: Array.isArray(parsed.profile.skills)
            ? parsed.profile.skills
            : INITIAL_RESUME_PROFILE.skills,
          experiences: Array.isArray(parsed.profile.experiences)
            ? parsed.profile.experiences
            : INITIAL_RESUME_PROFILE.experiences,
        };
        const safeRoadmap: RoadmapState = parsed.roadmap
          ? {
              ...INITIAL_ROADMAP,
              ...parsed.roadmap,
              milestones: Array.isArray(parsed.roadmap.milestones)
                ? parsed.roadmap.milestones
                : INITIAL_ROADMAP.milestones,
            }
          : INITIAL_ROADMAP;
        return {
          profile: safeProfile,
          applications: parsed.applications,
          actions: Array.isArray(parsed.actions) ? parsed.actions : INITIAL_ACTIONS,
          roadmap: safeRoadmap,
        };
      }
    }
  } catch {
    // Fallback to initial workspace
  }
  return {
    profile: INITIAL_RESUME_PROFILE,
    applications: INITIAL_APPLICATIONS,
    actions: INITIAL_ACTIONS,
    roadmap: INITIAL_ROADMAP,
  };
}

function loadTheme(): 'dark' | 'light' {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

function loadBoolFlag(key: string, fallback: boolean): boolean {
  try {
    const stored = window.localStorage.getItem(key);
    if (stored === 'true') return true;
    if (stored === 'false') return false;
  } catch {
    // Ignore
  }
  return fallback;
}

function loadNumberFlag(key: string, fallback: number): number {
  try {
    const stored = window.localStorage.getItem(key);
    if (stored !== null) {
      const parsed = Number(stored);
      if (Number.isFinite(parsed) && parsed >= 0) return parsed;
    }
  } catch {
    // Ignore
  }
  return fallback;
}

export default function App() {
  const [initial] = useState<PersistedWorkspace>(() => loadWorkspace());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    loadBoolFlag(SIDEBAR_KEY, false)
  );
  const [practicedCount, setPracticedCount] = useState<number>(() =>
    loadNumberFlag(PRACTICE_KEY, 1)
  );
  const shouldReduceMotion = useReducedMotion();

  const [activeSection, setActiveSection] = useState<WorkspaceSection>('overview');
  const [profile, setProfile] = useState<ResumeProfile>(initial.profile);
  const [applications, setApplications] = useState<JobApplication[]>(
    initial.applications
  );
  const [actions, setActions] = useState<ActionItem[]>(initial.actions);
  const [roadmap, setRoadmap] = useState<RoadmapState>(initial.roadmap);

  const [selectedPipelineAppId, setSelectedPipelineAppId] = useState<string | null>(
    initial.applications[0]?.id ?? null
  );
  const [pipelineStageFilter, setPipelineStageFilter] = useState<
    'All' | ApplicationStage
  >('All');
  const [preselectedAppId, setPreselectedAppId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (title: string, tone: 'success' | 'info' | 'error' = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), {id, title, tone}]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_KEY, String(sidebarCollapsed));
    } catch {
      // Ignore
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PRACTICE_KEY, String(practicedCount));
    } catch {
      // Ignore
    }
  }, [practicedCount]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedWorkspace = {
        profile,
        applications,
        actions,
        roadmap,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile, applications, actions, roadmap]);

  const notifications = useMemo(
    () => buildNotifications(applications, actions),
    [applications, actions]
  );

  const handleMarkAllRead = () => {
    setReadNotificationIds(notifications.map((n) => n.id));
  };

  const handleSelectNotification = (notif: OsNotification) => {
    setReadNotificationIds((prev) =>
      prev.includes(notif.id) ? prev : [...prev, notif.id]
    );
    if (notif.appId && notif.section === 'pipeline') {
      setSelectedPipelineAppId(notif.appId);
      setPipelineStageFilter('All');
      setActiveSection('pipeline');
    } else if (notif.appId && notif.section === 'interview') {
      setPreselectedAppId(notif.appId);
      setActiveSection('interview');
    } else {
      setActiveSection(notif.section);
    }
  };

  const handleAddApplication = (newApp: Omit<JobApplication, 'id'>) => {
    const created: JobApplication = {
      ...newApp,
      id: `app-${Date.now()}`,
    };
    setApplications((prev) => [created, ...prev]);
    setSelectedPipelineAppId(created.id);
    setPipelineStageFilter('All');
    setActiveSection('pipeline');
    notify(`Added ${created.company} to pipeline`, 'success');
  };

  const handleUpdateApplication = (
    id: string,
    updates: Partial<JobApplication>
  ) => {
    setApplications((prev) =>
      prev.map((app) => (app.id === id ? {...app, ...updates} : app))
    );
  };

  const handleDeleteApplication = (id: string) => {
    setApplications((prev) => prev.filter((app) => app.id !== id));
    setSelectedPipelineAppId((prev) => (prev === id ? null : prev));
    setPreselectedAppId((prev) => (prev === id ? null : prev));
  };

  const handleToggleAction = (id: string) => {
    setActions((prev) =>
      prev.map((item) =>
        item.id === id ? {...item, completed: !item.completed} : item
      )
    );
  };

  const handleAddAction = (title: string, dueDate: string) => {
    const created: ActionItem = {
      id: `act-${Date.now()}`,
      title,
      dueDate,
      completed: false,
    };
    setActions((prev) => [created, ...prev]);
    notify('Added task to Priority Action Queue', 'success');
  };

  const handleDeleteAction = (id: string) => {
    setActions((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateProfile = (updates: Partial<ResumeProfile>) => {
    setProfile((prev) => ({...prev, ...updates}));
  };

  const handleAddSkillFromRoadmap = (skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    setProfile((prev) => {
      if (prev.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return {...prev, skills: [...prev.skills, trimmed]};
    });
  };

  const handleUpdateRoadmap = (updates: Partial<RoadmapState>) => {
    setRoadmap((prev) => ({...prev, ...updates}));
  };

  const handleToggleMilestone = (id: string) => {
    setRoadmap((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) =>
        m.id === id ? {...m, completed: !m.completed} : m
      ),
    }));
  };

  const handleResetWorkspace = () => {
    setProfile(INITIAL_RESUME_PROFILE);
    setApplications(INITIAL_APPLICATIONS);
    setActions(INITIAL_ACTIONS);
    setRoadmap(INITIAL_ROADMAP);
    setSelectedPipelineAppId(INITIAL_APPLICATIONS[0]?.id ?? null);
    setPipelineStageFilter('All');
    setPreselectedAppId(null);
    setPracticedCount(1);
    setReadNotificationIds([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(PRACTICE_KEY);
    } catch {
      // Ignore
    }
    notify('Workspace reset to demo baseline', 'info');
  };

  const handleInspectFromOverview = (appId: string) => {
    setSelectedPipelineAppId(appId);
    setPipelineStageFilter('All');
    setActiveSection('pipeline');
  };

  const handleJumpToPipelineStage = (stage: ApplicationStage) => {
    setPipelineStageFilter(stage);
    setActiveSection('pipeline');
  };

  const handleStartResumeTailor = (appId: string) => {
    setPreselectedAppId(appId);
    setActiveSection('resume');
  };

  const handleStartInterviewPrep = (appId: string) => {
    setPreselectedAppId(appId);
    setActiveSection('interview');
  };

  return (
    <div className="min-h-screen flex bg-[#F6F5F1] dark:bg-[#09090B] text-zinc-950 dark:text-zinc-100 os-grid-bg relative">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(sec) => {
          if (sec === 'pipeline') setPipelineStageFilter('All');
          setActiveSection(sec);
        }}
        profile={profile}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onEditProfile={() => setProfileModalOpen(true)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col relative">
        <TopBar
          activeSection={activeSection}
          profile={profile}
          theme={theme}
          notifications={notifications}
          readNotificationIds={readNotificationIds}
          onMarkAllRead={handleMarkAllRead}
          onSelectNotification={handleSelectNotification}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onOpenProfileModal={() => setProfileModalOpen(true)}
          onResetWorkspace={handleResetWorkspace}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAddApplication={() => setAddModalOpen(true)}
        />

        <main className="relative z-10 flex-1 px-4 sm:px-8 py-8 max-w-7xl w-full mx-auto flex flex-col justify-between">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={shouldReduceMotion ? false : {opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              exit={shouldReduceMotion ? undefined : {opacity: 0, y: -4}}
              transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
            >
              {activeSection === 'overview' && (
                <OverviewView
                  profile={profile}
                  applications={applications}
                  actions={actions}
                  roadmap={roadmap}
                  practicedCount={practicedCount}
                  onToggleAction={handleToggleAction}
                  onAddAction={handleAddAction}
                  onDeleteAction={handleDeleteAction}
                  onNavigate={setActiveSection}
                  onInspectApplication={handleInspectFromOverview}
                  onJumpToPipelineStage={handleJumpToPipelineStage}
                  onStartResumeTailor={handleStartResumeTailor}
                  onStartInterviewPrep={handleStartInterviewPrep}
                />
              )}

              {activeSection === 'pipeline' && (
                <PipelineView
                  applications={applications}
                  profile={profile}
                  selectedAppId={selectedPipelineAppId}
                  initialStageFilter={pipelineStageFilter}
                  onSelectApp={setSelectedPipelineAppId}
                  onUpdateApp={handleUpdateApplication}
                  onDeleteApp={handleDeleteApplication}
                  onOpenAddModal={() => setAddModalOpen(true)}
                  onStartResumeTailor={handleStartResumeTailor}
                  onStartInterviewPrep={handleStartInterviewPrep}
                  onNotify={notify}
                />
              )}

              {activeSection === 'resume' && (
                <ResumeStudioView
                  profile={profile}
                  applications={applications}
                  preselectedAppId={preselectedAppId}
                  onUpdateProfile={handleUpdateProfile}
                  onNotify={notify}
                />
              )}

              {activeSection === 'interview' && (
                <InterviewLabView
                  applications={applications}
                  profile={profile}
                  roadmap={roadmap}
                  practicedCount={practicedCount}
                  preselectedAppId={preselectedAppId}
                  onRecordPractice={() => setPracticedCount((prev) => prev + 1)}
                  onNotify={notify}
                />
              )}

              {activeSection === 'roadmap' && (
                <RoadmapView
                  profile={profile}
                  applications={applications}
                  roadmap={roadmap}
                  onUpdateRoadmap={handleUpdateRoadmap}
                  onToggleMilestone={handleToggleMilestone}
                  onAddSkill={handleAddSkillFromRoadmap}
                  onNotify={notify}
                />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Editorial Brand Colophon Footer */}
          <footer className="mt-14 pt-6 border-t border-zinc-200 dark:border-zinc-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
            <div className="flex items-center gap-2.5">
              <CareerOsLogo className="h-4 w-4" />
              <span className="font-editorial font-medium text-zinc-800 dark:text-zinc-200">
                CareerOS
              </span>
              <span aria-hidden="true">·</span>
              <span>Career Operating System</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors"
              >
                Command Palette (⌘K)
              </button>
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors"
              >
                Profile Settings
              </button>
            </div>
          </footer>
        </main>
      </div>

      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        applications={applications}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onNavigate={setActiveSection}
        onInspectApplication={handleInspectFromOverview}
        onStartResumeTailor={handleStartResumeTailor}
        onStartInterviewPrep={handleStartInterviewPrep}
        onOpenAddModal={() => setAddModalOpen(true)}
      />

      <AddApplicationModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSave={handleAddApplication}
      />

      <ProfileModal
        isOpen={profileModalOpen}
        profile={profile}
        onClose={() => setProfileModalOpen(false)}
        onSave={(updates) => {
          handleUpdateProfile(updates);
          notify('Updated career profile', 'success');
        }}
        onResetWorkspace={handleResetWorkspace}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
