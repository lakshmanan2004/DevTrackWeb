import React, { Suspense, lazy } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileBottomNav } from './MobileBottomNav';
import { MobileNavProvider } from '../../context/MobileNavContext';
import { Role } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { WallpaperModal } from '../theme/WallpaperModal';
import { StarfieldBackground } from '../space/StarfieldBackground';
import { AchievementToast } from '../developer/AchievementToast';

// Lazy-load Command Palette (cmdk) so it doesn't inflate initial bundle size
const CommandPalette = lazy(() => import('../common/CommandPalette'));

interface AppShellProps {
  role: Role;
}

function PageFallback() {
  return (
    <div className="flex flex-1 items-center justify-center p-8 sm:p-12 min-h-[300px]">
      <div className="h-7 w-7 rounded-full border-2 border-brand/30 border-t-brand animate-spin" />
    </div>
  );
}

export function AppShell({ role }: AppShellProps) {
  const { wallpaper, isWallpaperModalOpen, closeWallpaperModal } = useTheme();
  const location = useLocation();
  const mainRef = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
      mainRef.current.scrollLeft = 0;
    }
  }, [location.pathname]);

  return (
    <MobileNavProvider>
      <div className="fixed inset-0 flex h-full w-full overflow-hidden bg-transparent">
        {/* SCENIC WALLPAPER OR MISSION STARFIELD BACKGROUND */}
        {wallpaper ? (
          <div
            className="pointer-events-none fixed inset-0 z-0 bg-slate-950 bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: `url(${wallpaper})`
            }}
          />
        ) : (
          <StarfieldBackground />
        )}

        {/* FLOATING FROSTED SIDEBAR (DESKTOP & MOBILE DRAWER) */}
        <Sidebar role={role} />

        {/* MAIN CONTENT AREA WITH CLEAN SCROLLING */}
        <main
          ref={mainRef}
          className="relative z-10 flex h-full min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden bg-transparent w-full max-w-full overscroll-none pb-16 md:pb-0"
          style={{ scrollbarGutter: 'stable' }}
        >
          <div key={location.pathname} className="animate-page-enter flex min-w-0 flex-1 flex-col w-full max-w-full">
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </div>
        </main>

        {/* MOBILE BOTTOM NAVIGATION BAR (FIXED ON MOBILE SCREENS < MD) */}
        <MobileBottomNav role={role} />

        {/* WALLPAPER THEME MODAL */}
        <WallpaperModal isOpen={isWallpaperModalOpen} onClose={closeWallpaperModal} />

        {/* GAMIFICATION ACHIEVEMENT NOTIFICATIONS (Developer Workspace) */}
        {role === 'developer' && <AchievementToast />}

        {/* GLOBAL CTRL+K COMMAND PALETTE (Lazy Loaded, Keyboard-first) */}
        <Suspense fallback={null}>
          <CommandPalette />
        </Suspense>
      </div>
    </MobileNavProvider>
  );
}
