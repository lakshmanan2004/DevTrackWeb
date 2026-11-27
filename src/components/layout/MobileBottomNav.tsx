import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboardIcon,
  ListChecksIcon,
  ClockIcon,
  BellIcon,
  MenuIcon,
  RadioIcon,
  UsersIcon,
  CheckSquareIcon,
  FolderKanbanIcon,
  UsersRoundIcon,
  TrendingUpIcon,
  BriefcaseIcon,
  BarChart3Icon,
  SettingsIcon
} from 'lucide-react';
import { Role } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useMobileNav } from '../../context/MobileNavContext';

interface MobileBottomNavProps {
  role: Role;
}

interface BottomTab {
  to?: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  isAction?: boolean;
}

export function MobileBottomNav({ role }: MobileBottomNavProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { badges } = useAuth();
  const { toggle, isOpen } = useMobileNav();

  const getTabs = (): BottomTab[] => {
    switch (role) {
      case 'developer':
        return [
          { to: '/developer', label: 'Dashboard', icon: <LayoutDashboardIcon className="h-5 w-5" /> },
          { to: '/developer/logs', label: 'Logs', icon: <ListChecksIcon className="h-5 w-5" /> },
          { to: '/developer/pending', label: 'Pending', icon: <ClockIcon className="h-5 w-5" />, badge: badges.pendingWorks },
          { to: '/developer/alerts', label: 'Alerts', icon: <BellIcon className="h-5 w-5" />, badge: badges.alerts },
          { label: 'Menu', icon: <MenuIcon className="h-5 w-5" />, isAction: true }
        ];
      case 'leader':
        return [
          { to: '/leader', label: 'Live', icon: <RadioIcon className="h-5 w-5" /> },
          { to: '/leader/developers', label: 'Devs', icon: <UsersIcon className="h-5 w-5" /> },
          { to: '/leader/approvals', label: 'Approvals', icon: <CheckSquareIcon className="h-5 w-5" />, badge: badges.approvals },
          { to: '/leader/alerts', label: 'Alerts', icon: <BellIcon className="h-5 w-5" />, badge: badges.alerts },
          { label: 'Menu', icon: <MenuIcon className="h-5 w-5" />, isAction: true }
        ];
      case 'manager':
        return [
          { to: '/manager', label: 'Projects', icon: <FolderKanbanIcon className="h-5 w-5" /> },
          { to: '/manager/teams', label: 'Teams', icon: <UsersRoundIcon className="h-5 w-5" /> },
          { to: '/manager/overview', label: 'Overview', icon: <TrendingUpIcon className="h-5 w-5" /> },
          { to: '/manager/alerts', label: 'Alerts', icon: <BellIcon className="h-5 w-5" />, badge: badges.alerts },
          { label: 'Menu', icon: <MenuIcon className="h-5 w-5" />, isAction: true }
        ];
      case 'admin':
      default:
        return [
          { to: '/admin', label: 'Users', icon: <UsersIcon className="h-5 w-5" /> },
          { to: '/admin/projects', label: 'Projects', icon: <BriefcaseIcon className="h-5 w-5" /> },
          { to: '/admin/performance', label: 'Metrics', icon: <BarChart3Icon className="h-5 w-5" /> },
          { to: '/admin/settings', label: 'Settings', icon: <SettingsIcon className="h-5 w-5" /> },
          { label: 'Menu', icon: <MenuIcon className="h-5 w-5" />, isAction: true }
        ];
    }
  };

  const tabs = getTabs();

  const isTabActive = (to?: string) => {
    if (!to) return false;
    if (to.split('/').length === 2) {
      return location.pathname === to;
    }
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 min-h-[64px] bg-white/90 dark:bg-slate-950/90 backdrop-blur-2xl border-t border-slate-200/80 dark:border-white/10 px-1.5 flex items-center justify-around select-none shadow-[0_-4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.4)] safe-area-bottom"
    >
      {tabs.map((tab, idx) => {
        if (tab.isAction) {
          return (
            <button
              key={`tab-action-${idx}`}
              type="button"
              onClick={toggle}
              aria-label="Open navigation drawer"
              className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all relative ${
                isOpen
                  ? 'text-blue-600 dark:text-blue-400 font-bold scale-105'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <div className="relative">
                {tab.icon}
                {isOpen && (
                  <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                )}
              </div>
              <span className="text-[10px] mt-0.5 font-semibold tracking-tight">{tab.label}</span>
            </button>
          );
        }

        const active = isTabActive(tab.to);

        return (
          <button
            key={tab.to || idx}
            type="button"
            onClick={() => tab.to && navigate(tab.to)}
            aria-current={active ? 'page' : undefined}
            className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all relative ${
              active
                ? 'text-blue-600 dark:text-blue-400 font-extrabold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white font-medium'
            }`}
          >
            <div className="relative">
              {tab.icon}
              {tab.badge && tab.badge > 0 ? (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 rounded-full bg-rose-500 text-white text-[9px] font-black px-1 flex items-center justify-center shadow-xs">
                  {tab.badge > 99 ? '99+' : tab.badge}
                </span>
              ) : null}
            </div>
            <span className={`text-[10px] mt-0.5 tracking-tight ${active ? 'font-bold' : 'font-medium'}`}>
              {tab.label}
            </span>
            {active && (
              <span className="absolute top-0.5 w-8 h-0.5 rounded-full bg-blue-600 dark:bg-blue-400" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
