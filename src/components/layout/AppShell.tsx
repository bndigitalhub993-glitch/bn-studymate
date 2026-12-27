import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Clock,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  MessageSquareText,
  Settings,
  Shield,
  Target,
  Users,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { useAuth } from '../../contexts/AuthContext';
import { BrandLogo } from '../common/BrandLogo';
import { PWAInstallButton } from '../common/PWAWidgets';

export type NavRoute =
  | 'dashboard'
  | 'planner'
  | 'checkin'
  | 'timer'
  | 'jamb'
  | 'university'
  | 'ai'
  | 'partners'
  | 'groups'
  | 'library'
  | 'analytics'
  | 'notifications'
  | 'subscription'
  | 'settings'
  | 'admin';

interface AppShellProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  unreadNotifications: number;
  children: React.ReactNode;
}

interface NavItem {
  id: NavRoute;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeRoute,
  onNavigate,
  unreadNotifications,
  children,
}) => {
  const { profile, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isJamb = profile?.category === 'jamb';

  const studyItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'planner', label: 'Study Planner', icon: CalendarDays },
    { id: 'checkin', label: 'Daily Check-In', icon: CheckSquare },
    { id: 'timer', label: 'Focus Timer', icon: Clock },
    isJamb
      ? { id: 'jamb', label: 'JAMB & CBT', icon: Target }
      : { id: 'university', label: 'Courses & GPA', icon: GraduationCap },
    { id: 'ai', label: 'AI Assistant', icon: MessageSquareText },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  const communityItems: NavItem[] = [
    { id: 'partners', label: 'Partners', icon: Users },
    { id: 'groups', label: 'Study Groups', icon: BookOpen },
    { id: 'library', label: 'Library', icon: Library },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
  ];

  const accountItems: NavItem[] = [
    { id: 'subscription', label: 'Plans', icon: CreditCard },
    { id: 'settings', label: 'Settings', icon: Settings },
    ...(isAdmin ? [{ id: 'admin' as NavRoute, label: 'Admin', icon: Shield }] : []),
  ];

  const handleNav = (id: NavRoute) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const renderNavSection = (title: string, items: NavItem[]) => (
    <div className="mb-5">
      <p className="px-3 mb-1.5 text-[11px] font-semibold text-[#756B82] tracking-wide uppercase">
        {title}
      </p>
      <div className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#6D28D9] text-white'
                  : 'text-[#463A58] hover:bg-[#F5F0FF] hover:text-[#4C1D95]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#6D28D9]'}`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`text-xs font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded-md ${
                    active ? 'bg-white/20 text-white' : 'bg-[#F5F0FF] text-[#6D28D9]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E9E1F2]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#E9E1F2] shrink-0">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="min-w-0 focus-visible:outline-[#6D28D9]"
          aria-label="BN StudyMate Dashboard"
        >
          <BrandLogo variant="sidebar" />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
          className="lg:hidden p-1.5 text-[#756B82] hover:text-[#241B35] hover:bg-[#F5F0FF] rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        {renderNavSection('Study', studyItems)}
        {renderNavSection('Community', communityItems)}
        {renderNavSection('Account', accountItems)}
      </div>

      <div className="p-3 border-t border-[#E9E1F2] space-y-2.5 shrink-0 bg-[#FAF8FF]">
        <PWAInstallButton variant="sidebar" />
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#241B35] truncate">
              {profile?.displayName || 'Student'}
            </p>
            <p className="text-[11px] text-[#756B82] truncate">
              {isJamb ? 'JAMB Candidate' : 'University Student'} ·{' '}
              {profile?.plan === 'premium' ? 'Premium' : 'Free'}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 text-[#756B82] hover:text-[#4C1D95] hover:bg-[#F5F0FF] rounded-lg transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
        <p className="px-2 text-[10px] text-[#756B82]">
          {APP_CONFIG.name} · {APP_CONFIG.brandAttribution}
        </p>
      </div>
    </div>
  );

  const mobileBottomItems: NavItem[] = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'planner', label: 'Planner', icon: CalendarDays },
    { id: 'timer', label: 'Timer', icon: Clock },
    { id: 'checkin', label: 'Check-In', icon: CheckSquare },
    { id: 'ai', label: 'AI Tutor', icon: MessageSquareText },
  ];

  const allItems = [...studyItems, ...communityItems, ...accountItems];
  const currentLabel = allItems.find((i) => i.id === activeRoute)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-[#F5F0FF] text-[#241B35] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#181026]/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur border-b border-[#E9E1F2] px-4 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1.5 text-[#463A58] hover:text-[#6D28D9] hover:bg-[#F5F0FF] rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden min-w-0">
              <button type="button" onClick={() => handleNav('dashboard')} className="block min-w-0">
                <BrandLogo variant="compact" />
              </button>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#756B82]">
                {isJamb ? 'JAMB Track' : 'University Track'}
              </span>
              <span className="text-[#D8CBE8]">/</span>
              <h1 className="font-bold text-[#241B35] truncate">{currentLabel}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('notifications')}
              aria-label="Notifications"
              className="relative p-2 text-[#463A58] hover:text-[#6D28D9] hover:bg-[#F5F0FF] rounded-lg transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-mono leading-4 text-center font-semibold">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleNav('ai')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#4C1D95] transition-colors whitespace-nowrap"
            >
              AI Study Assistant
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>

        <footer className="hidden lg:flex max-w-6xl w-full mx-auto px-8 pb-6 items-center justify-between text-xs text-[#756B82]">
          <span>
            <strong className="font-semibold text-[#241B35]">{APP_CONFIG.name}</strong>{' '}
            {APP_CONFIG.brandAttribution}
          </span>
          <span className="text-[#6D28D9] font-medium">{APP_CONFIG.tagline}</span>
        </footer>
      </div>

      {/* Android-Friendly Mobile Bottom Navigation */}
      <nav
        aria-label="Quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white border-t border-[#E9E1F2] grid grid-cols-5"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active ? 'text-[#6D28D9] font-semibold' : 'text-[#756B82] hover:text-[#4C1D95]'
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[#6D28D9]" />
              )}
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
