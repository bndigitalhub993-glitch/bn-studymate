import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { OfflineIndicator } from './components/common/PWAWidgets';
import { BrandLogo } from './components/common/BrandLogo';
import { APP_CONFIG } from './config/appConfig';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AuthLanding } from './components/auth/AuthLanding';
import { VerifyEmailScreen } from './components/auth/VerifyEmailScreen';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { AppShell, NavRoute } from './components/layout/AppShell';
import { useStudentData } from './hooks/useStudentData';
import { DashboardView } from './components/dashboard/DashboardView';
import { StudyPlannerView } from './components/planner/StudyPlannerView';
import { DailyCheckinView } from './components/checkin/DailyCheckinView';
import { FocusTimerView } from './components/timer/FocusTimerView';
import { JambPrepView } from './components/jamb/JambPrepView';
import { UniversityView } from './components/university/UniversityView';
import { AiAssistantView } from './components/ai/AiAssistantView';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { PartnersView } from './components/partners/PartnersView';
import { StudyGroupsView } from './components/groups/StudyGroupsView';
import { LibraryView } from './components/library/LibraryView';
import { NotificationsView, SettingsView, SubscriptionView } from './components/account/AccountViews';
import { AdminDashboardView } from './components/admin/AdminDashboardView';

const AuthenticatedWorkspace: React.FC = () => {
  const { profile } = useAuth();
  const [route, setRoute] = useState<NavRoute>('dashboard');
  const data = useStudentData();

  const renderRoute = () => {
    switch (route) {
      case 'dashboard':
        return (
          <DashboardView
            loading={data.loading}
            schedules={data.schedules}
            goals={data.goals}
            checkins={data.checkins}
            focusSessions={data.focusSessions}
            courses={data.courses}
            assignments={data.assignments}
            cbtAttempts={data.cbtAttempts}
            announcements={data.announcements}
            onNavigate={setRoute}
            onToggleSchedule={(s) =>
              data.updateSchedule(s.id, { completed: !s.completed, missed: false })
            }
          />
        );
      case 'planner':
        return (
          <StudyPlannerView
            schedules={data.schedules}
            goals={data.goals}
            courses={data.courses}
            onAddSchedule={data.addSchedule}
            onUpdateSchedule={data.updateSchedule}
            onRemoveSchedule={data.removeSchedule}
            onAddGoal={data.addGoal}
            onUpdateGoal={data.updateGoal}
            onRemoveGoal={data.removeGoal}
          />
        );
      case 'checkin':
        return <DailyCheckinView checkins={data.checkins} onSubmitCheckin={data.addCheckin} />;
      case 'timer':
        return (
          <FocusTimerView
            sessions={data.focusSessions}
            courses={data.courses}
            onSaveSession={data.addFocusSession}
          />
        );
      case 'jamb':
        return profile?.category === 'jamb' ? (
          <JambPrepView
            topics={data.jambTopics}
            attempts={data.cbtAttempts}
            onAddTopic={data.addJambTopic}
            onUpdateTopic={data.updateJambTopic}
            onRemoveTopic={data.removeJambTopic}
            onSaveAttempt={data.addCbtAttempt}
          />
        ) : (
          <UniversityView
            courses={data.courses}
            assignments={data.assignments}
            notes={data.notes}
            onAddCourse={data.addCourse}
            onUpdateCourse={data.updateCourse}
            onRemoveCourse={data.removeCourse}
            onAddAssignment={data.addAssignment}
            onUpdateAssignment={data.updateAssignment}
            onRemoveAssignment={data.removeAssignment}
            onAddNote={data.addNote}
            onRemoveNote={data.removeNote}
          />
        );
      case 'university':
        return (
          <UniversityView
            courses={data.courses}
            assignments={data.assignments}
            notes={data.notes}
            onAddCourse={data.addCourse}
            onUpdateCourse={data.updateCourse}
            onRemoveCourse={data.removeCourse}
            onAddAssignment={data.addAssignment}
            onUpdateAssignment={data.updateAssignment}
            onRemoveAssignment={data.removeAssignment}
            onAddNote={data.addNote}
            onRemoveNote={data.removeNote}
          />
        );
      case 'ai':
        return <AiAssistantView />;
      case 'analytics':
        return (
          <AnalyticsView
            schedules={data.schedules}
            goals={data.goals}
            checkins={data.checkins}
            focusSessions={data.focusSessions}
            cbtAttempts={data.cbtAttempts}
          />
        );
      case 'partners':
        return <PartnersView />;
      case 'groups':
        return <StudyGroupsView />;
      case 'library':
        return <LibraryView />;
      case 'notifications':
        return (
          <NotificationsView
            notifications={data.notifications}
            onMarkRead={data.markNotificationRead}
          />
        );
      case 'subscription':
        return <SubscriptionView />;
      case 'settings':
        return <SettingsView />;
      case 'admin':
        return <AdminDashboardView />;
      default:
        return null;
    }
  };

  return (
    <AppShell
      activeRoute={route}
      onNavigate={setRoute}
      unreadNotifications={data.unreadNotifications}
    >
      {renderRoute()}
    </AppShell>
  );
};

const RootRouter: React.FC = () => {
  const { authReady, firebaseUser, emailUnverified, profile } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F0FF] flex flex-col items-center justify-center p-6">
        <BrandLogo variant="hero" showTagline />
        <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[#756B82]">
          <Loader2 className="w-4 h-4 animate-spin text-[#6D28D9]" />
          Loading {APP_CONFIG.name}...
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <AuthLanding />;
  }

  if (emailUnverified) {
    return <VerifyEmailScreen />;
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F5F0FF] flex flex-col items-center justify-center p-6">
        <BrandLogo variant="hero" />
        <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[#756B82]">
          <Loader2 className="w-4 h-4 animate-spin text-[#6D28D9]" />
          Preparing your workspace...
        </div>
      </div>
    );
  }

  if (!profile.onboardingComplete || !profile.category) {
    return <OnboardingFlow />;
  }

  return <AuthenticatedWorkspace />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <RootRouter />
        <OfflineIndicator />
      </AuthProvider>
    </ErrorBoundary>
  );
}
