import {useEffect, useState} from 'react';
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

const STORAGE_KEY = 'careeros_workspace_v1';
const THEME_KEY = 'careeros_theme_v1';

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
        return {
          profile: parsed.profile,
          applications: parsed.applications,
          actions: Array.isArray(parsed.actions) ? parsed.actions : INITIAL_ACTIONS,
          roadmap: parsed.roadmap ?? INITIAL_ROADMAP,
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

export default function App() {
  const [initial] = useState<PersistedWorkspace>(() => loadWorkspace());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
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

  const handleAddApplication = (newApp: Omit<JobApplication, 'id'>) => {
    const created: JobApplication = {
      ...newApp,
      id: `app-${Date.now()}`,
    };
    setApplications((prev) => [created, ...prev]);
    setSelectedPipelineAppId(created.id);
    setPipelineStageFilter('All');
    setActiveSection('pipeline');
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
  };

  const handleDeleteAction = (id: string) => {
    setActions((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateProfile = (updates: Partial<ResumeProfile>) => {
    setProfile((prev) => ({...prev, ...updates}));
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
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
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
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#050811] text-slate-900 dark:text-slate-100 os-grid-bg relative">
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
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col relative">
        <div
          aria-hidden="true"
          className="pointer-events-none select-none fixed inset-0 lg:left-64 flex items-center justify-center overflow-hidden z-0"
        >
          <span className="font-display font-bold tracking-tight text-[clamp(4.5rem,14vw,11rem)] text-slate-900/[0.03] dark:text-white/[0.03] -rotate-12 whitespace-nowrap">
            CareerOS
          </span>
        </div>

        <TopBar
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAddApplication={() => setAddModalOpen(true)}
        />

        <main className="relative z-10 flex-1 px-4 sm:px-8 py-8 max-w-7xl w-full mx-auto">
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
                />
              )}

              {activeSection === 'resume' && (
                <ResumeStudioView
                  profile={profile}
                  applications={applications}
                  preselectedAppId={preselectedAppId}
                  onUpdateProfile={handleUpdateProfile}
                />
              )}

              {activeSection === 'interview' && (
                <InterviewLabView
                  applications={applications}
                  profile={profile}
                  preselectedAppId={preselectedAppId}
                />
              )}

              {activeSection === 'roadmap' && (
                <RoadmapView
                  profile={profile}
                  applications={applications}
                  roadmap={roadmap}
                  onUpdateRoadmap={handleUpdateRoadmap}
                  onToggleMilestone={handleToggleMilestone}
                />
              )}
            </motion.div>
          </AnimatePresence>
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
        onSave={handleUpdateProfile}
        onResetWorkspace={handleResetWorkspace}
      />
    </div>
  );
}
