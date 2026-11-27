import React, { useState, useEffect, useCallback } from 'react';
import {
  LaptopIcon,
  SmartphoneIcon,
  TabletIcon,
  MonitorIcon,
  GlobeIcon,
  ClockIcon,
  LogOutIcon,
  ShieldCheckIcon,
  CheckCircle2Icon,
  AlertCircleIcon,
  RefreshCwIcon,
  Trash2Icon,
  RadioIcon
} from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { onSocketEvent } from '../../api/socket';
import { ConnectedDevice } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

function formatLoginTime(isoString: string): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return isoString;
  }
}

function formatRelativeTime(isoString: string): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  } catch {
    return 'Recently';
  }
}

export function ConnectedDevicesSection() {
  const { logout } = useAuth();
  const [sessions, setSessions] = useState<ConnectedDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [confirmingAllOthers, setConfirmingAllOthers] = useState(false);
  const [isSigningOutAll, setIsSigningOutAll] = useState(false);

  const fetchSessions = useCallback(async (isSilent = false) => {
    if (!isSilent) setRefreshing(true);
    try {
      const res = await api<{ sessions: ConnectedDevice[] }>('/api/auth/sessions');
      if (res && Array.isArray(res.sessions)) {
        setSessions(res.sessions);
      }
    } catch (_err) {
      // silently ignore if unmounted or unauthorized
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();

    // Auto-update list when any session is revoked or on periodic pulse
    const unsub = onSocketEvent('session:revoked', () => {
      fetchSessions(true);
    });

    const interval = setInterval(() => {
      fetchSessions(true);
    }, 45000);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [fetchSessions]);

  const handleSignOutSingle = async (session: ConnectedDevice) => {
    setRevokingId(session.id);
    setActionMessage(null);
    try {
      const res = await api<{ ok: boolean; isCurrent: boolean; message: string }>(
        `/api/auth/sessions/${session.id}`,
        { method: 'DELETE' }
      );
      if (res.isCurrent) {
        logout();
        return;
      }
      setActionMessage({ text: res.message || 'Device signed out successfully ✓' });
      setSessions((prev) => prev.filter((s) => s.id !== session.id));
      setConfirmingId(null);
      setTimeout(() => setActionMessage(null), 3500);
    } catch (err: any) {
      setActionMessage({ text: err.message || 'Failed to sign out device', error: true });
    } finally {
      setRevokingId(null);
    }
  };

  const handleSignOutAllOthers = async () => {
    setIsSigningOutAll(true);
    setActionMessage(null);
    try {
      const res = await api<{ ok: boolean; count: number; message: string }>(
        '/api/auth/sessions',
        { method: 'DELETE' }
      );
      setActionMessage({ text: res.message || 'Signed out of other devices successfully ✓' });
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      setConfirmingAllOthers(false);
      setTimeout(() => setActionMessage(null), 3500);
    } catch (err: any) {
      setActionMessage({ text: err.message || 'Failed to sign out other devices', error: true });
    } finally {
      setIsSigningOutAll(false);
    }
  };

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType?.toLowerCase()) {
      case 'mobile':
        return <SmartphoneIcon className="h-5 w-5 text-indigo-500 shrink-0" />;
      case 'tablet':
        return <TabletIcon className="h-5 w-5 text-teal-500 shrink-0" />;
      case 'desktop':
      default:
        return <LaptopIcon className="h-5 w-5 text-blue-500 shrink-0" />;
    }
  };

  return (
    <section className="glass-card rounded-3xl p-4 sm:p-6 shadow-glass space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-2xl glass-surface flex items-center justify-center shadow-xs">
            <ShieldCheckIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy dark:text-white flex items-center gap-2">
              Connected Devices
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                {sessions.length} {sessions.length === 1 ? 'Device' : 'Devices'}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Devices currently signed in to your account with login history and remote sign-out
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => fetchSessions()}
            disabled={refreshing}
            className="glass-surface inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer shadow-xs disabled:opacity-60"
            title="Refresh connected devices"
          >
            <RefreshCwIcon className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-blue-500' : ''}`} />
            <span>{refreshing ? 'Refreshing…' : 'Refresh'}</span>
          </button>

          {otherSessionsCount > 0 && (
            <>
              {!confirmingAllOthers ? (
                <button
                  type="button"
                  onClick={() => setConfirmingAllOthers(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition-all cursor-pointer"
                >
                  <LogOutIcon className="h-3.5 w-3.5" />
                  <span>Sign Out Other Devices ({otherSessionsCount})</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-rose-500/15 border border-rose-500/30">
                  <span className="text-2xs font-bold text-rose-700 dark:text-rose-300 px-1">
                    Sign out {otherSessionsCount} other {otherSessionsCount === 1 ? 'device' : 'devices'}?
                  </span>
                  <button
                    type="button"
                    disabled={isSigningOutAll}
                    onClick={handleSignOutAllOthers}
                    className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-2 py-1 text-2xs font-bold transition-all shadow-xs"
                  >
                    {isSigningOutAll ? 'Signing out…' : 'Yes, Sign Out'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingAllOthers(false)}
                    className="rounded-lg glass-surface hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 text-2xs font-semibold transition-all"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Action Notice / Feedback message */}
      {actionMessage && (
        <div
          className={`flex items-center gap-2 p-3 rounded-2xl text-xs font-semibold transition-all ${
            actionMessage.error
              ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-500/30'
              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30'
          }`}
        >
          {actionMessage.error ? (
            <AlertCircleIcon className="h-4 w-4 shrink-0 text-rose-500" />
          ) : (
            <CheckCircle2Icon className="h-4 w-4 shrink-0 text-emerald-500" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Devices List */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-8 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
            <RefreshCwIcon className="h-5 w-5 animate-spin mx-auto mb-2 text-blue-500/60" />
            Loading connected devices…
          </div>
        ) : sessions.length === 0 ? (
          <div className="py-8 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
            No active sessions found.
          </div>
        ) : (
          sessions.map((session) => {
            const isCurrent = session.isCurrent;
            const isConfirming = confirmingId === session.id;
            const isRevoking = revokingId === session.id;

            return (
              <div
                key={session.id}
                className={`group relative rounded-2xl p-4 transition-all border ${
                  isCurrent
                    ? 'glass-card border-emerald-500/30 bg-emerald-500/5 shadow-xs ring-1 ring-emerald-500/20'
                    : 'glass-subcard hover-tile border-slate-200/70 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Left: Device Icon & Info */}
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                        isCurrent
                          ? 'bg-emerald-500/15 border border-emerald-500/30'
                          : 'glass-surface border border-slate-200/60 dark:border-white/10'
                      }`}
                    >
                      {getDeviceIcon(session.deviceType)}
                    </div>

                    <div className="min-w-0 flex-1">
                      {/* Device title & Badges */}
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-navy dark:text-white truncate">
                          {session.browser} on {session.os}
                        </h3>

                        {isCurrent ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40 shadow-2xs">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            Active Device (This Session)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-bold bg-slate-500/10 text-slate-600 dark:text-slate-300 border border-slate-500/20">
                            <RadioIcon className="h-3 w-3 text-slate-400" />
                            Active {formatRelativeTime(session.lastActiveAt)}
                          </span>
                        )}
                      </div>

                      {/* Metadata Row: IP Address & Login time */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <GlobeIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="font-mono text-2xs">{session.ip || 'Unknown IP'}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 font-medium">
                          <ClockIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span>Last login: <strong className="text-slate-700 dark:text-slate-300">{formatLoginTime(session.loginTime)}</strong></span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Sign Out Action */}
                  <div className="flex items-center sm:self-center shrink-0">
                    {!isConfirming ? (
                      <button
                        type="button"
                        onClick={() => setConfirmingId(session.id)}
                        disabled={isRevoking}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer shadow-xs ${
                          isCurrent
                            ? 'text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 border border-slate-200/80 dark:border-white/10'
                            : 'text-rose-600 dark:text-rose-400 hover:text-white hover:bg-rose-600 border border-rose-500/30 bg-rose-500/10'
                        }`}
                        title={isCurrent ? 'Sign out of this session' : 'Sign out this device'}
                      >
                        <LogOutIcon className="h-3.5 w-3.5" />
                        <span>{isCurrent ? 'Sign Out' : 'Sign Out Device'}</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-rose-500/15 border border-rose-500/30">
                        <span className="text-2xs font-bold text-rose-700 dark:text-rose-300 px-1">
                          {isCurrent ? 'Sign out now?' : 'Sign out device?'}
                        </span>
                        <button
                          type="button"
                          disabled={isRevoking}
                          onClick={() => handleSignOutSingle(session)}
                          className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 text-2xs font-bold transition-all shadow-xs"
                        >
                          {isRevoking ? 'Signing out…' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(null)}
                          className="rounded-lg glass-surface hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 text-2xs font-semibold transition-all"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-slate-200/60 dark:border-white/10 pt-3 flex items-center justify-between text-2xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <ShieldCheckIcon className="h-3.5 w-3.5 text-blue-500 shrink-0" />
          <span>If you see an unfamiliar device, sign it out immediately and update your password.</span>
        </span>
      </div>
    </section>
  );
}
