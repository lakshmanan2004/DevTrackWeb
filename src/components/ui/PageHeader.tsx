import React from 'react';
import { MenuIcon } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { useMobileNav } from '../../context/MobileNavContext';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  showThemeToggle?: boolean;
}

export const PageHeader = React.memo(function PageHeader({
  title,
  subtitle,
  actions,
  showThemeToggle = false
}: PageHeaderProps) {
  const { toggle } = useMobileNav();

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        width: '100%',
        boxSizing: 'border-box',
        flexShrink: 0,
        borderRadius: 0,
        margin: 0
      }}
      className="glass-header sticky top-0 z-40 flex min-h-[58px] sm:min-h-[68px] w-full shrink-0 items-center justify-between gap-2.5 sm:gap-4 px-3.5 sm:px-6 select-none rounded-none border-b border-slate-200/80 dark:border-white/10"
    >
      {/* Left: Mobile Drawer Hamburger Toggle & Title */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        {/* Mobile Hamburger Menu Toggle (< md) */}
        <button
          type="button"
          onClick={toggle}
          className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl glass-surface text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 shrink-0 cursor-pointer shadow-2xs border border-slate-200/80 dark:border-white/10"
          aria-label="Toggle navigation drawer"
          title="Open menu"
        >
          <MenuIcon className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 truncate text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right: Actions Container */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 flex-wrap justify-end">
        {actions}
        {showThemeToggle && <ThemeToggle variant="button" />}
      </div>
    </header>
  );
});
