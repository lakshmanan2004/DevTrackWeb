import React, { useState } from 'react';
import {
  CalendarIcon,
  CheckCircle2Icon,
  GitCommitVerticalIcon,
  OctagonAlertIcon,
  PaperclipIcon,
  TimerIcon,
  HighlighterIcon,
  EyeIcon,
  FileTextIcon,
  XIcon,
  PalmtreeIcon,
  PlusIcon
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { TaskStatusBadge } from '../../components/ui/TaskStatusBadge';
import { Button } from '../../components/ui/Button';
import { ApplyLeaveModal } from '../../components/developer/ApplyLeaveModal';
import { CheckInModal } from '../../components/developer/CheckInModal';
import { useMyLogs, useLeaves } from '../../hooks/useLive';
import { fileUrl } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { isLogLate } from '../../utils/logTimeliness';
import { formatLogTitle } from '../../utils/logTitle';

const getTodayDateStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function WorkLogs() {
  const { user } = useAuth();
  const [date, setDate] = useState<string>(getTodayDateStr);
  const { data, loading, refetch: refetchLogs } = useMyLogs(date);
  const todayLogs = data?.logs || [];
  const stats = data?.stats;

  const [modalOpen, setModalOpen] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const { data: leaveData, refetch: refetchLeaves } = useLeaves(date === 'all' ? undefined : date);
  const currentDayLeave = leaveData?.leaves?.find((l: any) => l.date === date);

  const [filter, setFilter] = useState('all');
  const [activeScreenshotModal, setActiveScreenshotModal] = useState<{ url: string; title: string } | null>(null);

  const counts = {
    all: todayLogs.length,
    done: todayLogs.filter((log: any) => log.status === 'done').length,
    progress: todayLogs.filter((log: any) => log.status === 'progress').length,
    blocked: todayLogs.filter((log: any) => log.status === 'blocked').length,
    changes_requested: todayLogs.filter((log: any) => log.review === 'changes_requested').length
  };

  const visible = filter === 'all'
    ? todayLogs
    : filter === 'changes_requested'
    ? todayLogs.filter((log: any) => log.review === 'changes_requested')
    : todayLogs.filter((log: any) => log.status === filter);

  const dateLabel = date === 'all'
    ? 'All Recorded Work Logs'
    : new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
        weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
      });

  const todayStr = getTodayDateStr();

  return (
    <>
      <PageHeader
        title="My Work Logs"
        subtitle={user?.leaderName ? `Only you and ${user.leaderName} can see these logs` : 'Only you and your Team Leader can see these logs'}
        actions={
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
            <Button
              size="sm"
              onClick={() => setModalOpen(true)}
              icon={<PlusIcon className="h-3.5 w-3.5" />}
            >
              <span className="hidden sm:inline">Log Work Now</span>
              <span className="sm:hidden">Log Work</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setLeaveModalOpen(true)}
              icon={<PalmtreeIcon className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />}
            >
              <span className="hidden sm:inline">{currentDayLeave ? 'Manage Leave' : 'Apply Leave / Half-Day'}</span>
              <span className="sm:hidden">{currentDayLeave ? 'Leave' : 'Leave'}</span>
            </Button>
            <div className="hidden sm:flex glass-surface items-center gap-1 rounded-full p-1">
              <SegmentedControl
                size="sm"
                ariaLabel="Filter work log date"
                value={date === todayStr ? todayStr : (date === 'all' ? 'all' : '')}
                onChange={(val) => setDate(val)}
                options={[
                  { id: todayStr, label: "Today's Logs" },
                  { id: 'all', label: 'Show All Logs' }
                ]}
              />

              <div className="h-4 w-px bg-white/20 dark:bg-white/10 mx-0.5" />

              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer rounded-full hover:bg-white/40 dark:hover:bg-white/10 transition-colors">
                <CalendarIcon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span className="sr-only">Pick a date</span>
                <input
                  type="date"
                  value={date === 'all' || date === todayStr ? '' : date}
                  onChange={(e) => setDate(e.target.value || 'all')}
                  className="bg-transparent text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
                />
              </label>
            </div>
          </div>
        }
      />

      <div className="flex-1 space-y-4 sm:space-y-5 p-3.5 sm:p-6 min-w-0">
        {/* Mobile-only Date Selector */}
        <div className="sm:hidden glass-card rounded-2xl p-2.5 flex items-center justify-between gap-2 shadow-xs">
          <SegmentedControl
            size="sm"
            ariaLabel="Filter work log date"
            value={date === todayStr ? todayStr : (date === 'all' ? 'all' : '')}
            onChange={(val) => setDate(val)}
            options={[
              { id: todayStr, label: "Today" },
              { id: 'all', label: "All Logs" }
            ]}
          />
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer rounded-xl glass-surface">
            <CalendarIcon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <input
              type="date"
              value={date === 'all' || date === todayStr ? '' : date}
              onChange={(e) => setDate(e.target.value || 'all')}
              className="bg-transparent text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer w-24"
            />
          </label>
        </div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-6 gap-y-2 glass-card rounded-2xl px-3.5 py-3 sm:px-5 sm:py-4 shadow-glass">
          <p className="text-xs sm:text-sm font-bold text-navy dark:text-white">{dateLabel}</p>
          {loading ? (
            <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">Loading logs…</p>
          ) : (
            <dl className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-1.5 text-xs sm:text-sm text-gray-600 dark:text-slate-300">
              <span>
                <dt className="inline font-semibold text-navy dark:text-white">{todayLogs.length}</dt>{' '}
                <dd className="inline">logs</dd>
              </span>
              {stats && (
                <>
                  <span>
                    <dt className="inline font-semibold text-navy dark:text-white">
                      {Math.floor(stats.activeMinutes / 60)}h {String(stats.activeMinutes % 60).padStart(2, '0')}m
                    </dt>{' '}
                    <dd className="inline">active</dd>
                  </span>
                  <span>
                    <dt className={`inline font-semibold ${stats.missed ? 'text-danger' : 'text-green-600 dark:text-emerald-400'}`}>{stats.missed}</dt>{' '}
                    <dd className="inline">missed</dd>
                  </span>
                </>
              )}
              <span>
                <dt className="inline font-bold text-amber-600 dark:text-amber-400">{counts.changes_requested}</dt>{' '}
                <dd className="inline font-medium text-amber-900 dark:text-amber-200">feedback notes</dd>
              </span>
            </dl>
          )}
        </div>

        <FilterPills
          ariaLabel="Filter logs by status"
          value={filter}
          onChange={setFilter}
          size="sm"
          options={[
            { id: 'all', label: 'All', count: counts.all },
            { id: 'changes_requested', label: 'Changes Requested', count: counts.changes_requested },
            { id: 'done', label: 'Done', count: counts.done },
            { id: 'progress', label: 'In Progress', count: counts.progress },
            { id: 'blocked', label: 'Blocked', count: counts.blocked }
          ]}
        />

        <div className="space-y-2.5 sm:space-y-4">
          {visible.map((log: any) => {
            const isLate = isLogLate(log);
            return (
            <article
              key={log.id}
              className={`glass-card rounded-2xl p-3.5 sm:p-5 shadow-glass transition-all ${
                isLate || log.review === 'changes_requested'
                  ? 'glass-amber border-l-4 !border-l-amber-500'
                  : log.status === 'blocked' || log.review === 'rejected'
                  ? 'glass-rose border-l-4 !border-l-rose-500'
                  : log.review === 'approved'
                  ? 'glass-emerald border-l-4 !border-l-emerald-500'
                  : 'glass-blue border-l-4 !border-l-brand'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                  <span
                    className={`rounded-md px-2 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold tabular-nums ${
                      log.status === 'blocked'
                        ? 'bg-danger-soft text-danger'
                        : 'bg-ok-soft text-green-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    }`}
                  >
                    {log.date ? `📅 ${log.date} · ${log.hourLabel}` : log.hourLabel}
                  </span>
                  <h2 className="text-xs sm:text-sm font-bold text-navy dark:text-white break-words">{formatLogTitle(log.task, log.description)}</h2>
                  {isLate && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 text-white px-2 py-0.5 text-[10px] font-extrabold shadow-xs uppercase tracking-wide">
                      ⚠️ Late
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <TaskStatusBadge status={log.status} />
                  <span className="text-[11px] sm:text-xs text-gray-500 dark:text-slate-400 tabular-nums">{log.submittedAt}</span>
                </div>
              </div>

              <p className="mt-2 sm:mt-3 max-w-3xl text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200 line-clamp-4 sm:line-clamp-none break-words">{log.description}</p>

              {/* Team Leader Targeted Feedback */}
              {log.targetedFeedback && log.targetedFeedback.length > 0 && (
                <div className="mt-4 space-y-3 rounded-2xl border border-amber-300/80 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-950/30 p-4 shadow-glass">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                      <HighlighterIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      Team Leader Specific Feedback ({log.targetedFeedback.length})
                    </span>
                    <span className="rounded-full bg-amber-200/80 dark:bg-amber-500/30 px-2.5 py-0.5 text-[10px] font-bold text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-500/30">
                      Action Needed on Highlighted Part
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {log.targetedFeedback.map((fb: any) => (
                      <div key={fb.id} className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-slate-900/70 p-3.5 shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/50 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-500/30">
                            <HighlighterIcon className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                            "{fb.highlightedText}"
                          </span>
                          <span className="text-[11px] text-gray-400 dark:text-slate-500">{fb.createdAt}</span>
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-gray-800 dark:text-slate-200">
                          <span className="font-bold text-navy dark:text-white">TL Feedback:</span> {fb.comment}
                        </p>

                        {fb.screenshotUrl && (
                          <div className="mt-3">
                            <p className="mb-1 text-[11px] font-semibold text-gray-500">
                              TL Uploaded Proof:
                            </p>
                            {(fb.screenshotUrl.split('?')[0].toLowerCase().endsWith('.pdf') || (fb.screenshotName && fb.screenshotName.toLowerCase().endsWith('.pdf'))) ? (
                              <a
                                href={fileUrl(fb.screenshotUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-xs font-semibold text-red-900 hover:bg-red-100 transition-colors"
                              >
                                <FileTextIcon className="h-4 w-4 text-red-600" />
                                <span className="underline">{fb.screenshotName || 'Attached PDF Document'}</span>
                                <span className="rounded bg-red-200 text-red-800 px-1.5 py-0.5 text-[10px] font-bold">Open PDF ↗</span>
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveScreenshotModal({
                                    url: fileUrl(fb.screenshotUrl),
                                    title: fb.screenshotName || 'TL Attached Screenshot'
                                  })
                                }
                                className="group relative inline-block overflow-hidden rounded-lg border border-hairline bg-gray-900"
                              >
                                <img
                                  src={fileUrl(fb.screenshotUrl)}
                                  alt={fb.screenshotName || 'TL Screenshot'}
                                  className="h-24 w-40 object-cover transition-transform group-hover:scale-105"
                                />
                                <div className="absolute inset-0 flex items-center justify-center bg-navy/40 opacity-0 transition-opacity group-hover:opacity-100">
                                  <span className="flex items-center gap-1 text-xs font-bold text-white">
                                    <EyeIcon className="h-4 w-4" /> View Full
                                  </span>
                                </div>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {log.blocker && (
                <div className="mt-3 flex gap-2 rounded-lg border border-red-200 bg-danger-soft px-3.5 py-3">
                  <OctagonAlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                  <p className="text-sm leading-relaxed text-red-900">{log.blocker}</p>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-x-3.5 sm:gap-x-5 gap-y-1.5 border-t border-hairline dark:border-white/10 pt-2.5 sm:pt-3 text-[11px] sm:text-xs text-gray-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <PaperclipIcon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  {log.attachmentUrl ? (
                    (log.attachmentUrl.split('?')[0].toLowerCase().endsWith('.pdf') || (log.attachment && log.attachment.toLowerCase().endsWith('.pdf'))) ? (
                      <a
                        href={fileUrl(log.attachmentUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-red-700 dark:text-rose-300 hover:underline cursor-pointer"
                      >
                        <FileTextIcon className="h-3.5 w-3.5 text-red-600 dark:text-rose-400" />
                        <span>{log.attachment || 'document.pdf'}</span>
                        <span className="rounded bg-red-100 dark:bg-rose-950/60 text-red-800 dark:text-rose-200 px-1 py-0.5 text-[10px] font-bold">Open PDF ↗</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveScreenshotModal({
                            url: fileUrl(log.attachmentUrl),
                            title: log.attachment || 'Screenshot Proof'
                          })
                        }
                        className="font-semibold text-brand dark:text-sky-300 hover:underline cursor-pointer"
                      >
                        {log.attachment}
                      </button>
                    )
                  ) : (
                    <span className="text-slate-700 dark:text-slate-300">{log.attachment}</span>
                  )}
                </span>
                {log.commits > 0 && (
                  <a
                    href={log.commitUrl || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-brand dark:text-sky-300 hover:underline"
                  >
                    <GitCommitVerticalIcon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    {log.commits} commit{log.commits > 1 ? 's' : ''} linked
                  </a>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <TimerIcon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  {log.activeMinutes} min active
                </span>
                <span
                  className={`ml-auto inline-flex items-center gap-1.5 font-semibold ${
                    log.review === 'approved'
                      ? 'text-green-600 dark:text-emerald-400'
                      : log.review === 'changes_requested'
                      ? 'text-amber-700 dark:text-amber-300 font-bold'
                      : log.review === 'rejected'
                      ? 'text-red-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {log.review === 'approved' ? (
                    <>
                      <CheckCircle2Icon className="h-3.5 w-3.5 text-green-600 dark:text-emerald-400" aria-hidden="true" />
                      Approved
                    </>
                  ) : log.review === 'changes_requested' ? (
                    <>
                      <HighlighterIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      Specific Feedback Provided (Resubmit Part)
                    </>
                  ) : log.review === 'rejected' ? (
                    <>
                      <XIcon className="h-3.5 w-3.5 text-red-600 dark:text-rose-400" aria-hidden="true" />
                      Rejected
                    </>
                  ) : (
                    <>
                      <TimerIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      Pending review
                    </>
                  )}
                </span>
              </div>
            </article>
          );})} 
          {!loading && visible.length === 0 && (
            <div className="glass-card rounded-2xl border-dashed border-gray-300 dark:border-white/10 p-6 sm:p-10 text-center">
              <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-brand/10 text-brand dark:text-sky-400">
                <TimerIcon className="h-5 w-5" />
              </div>
              <p className="text-sm sm:text-base font-bold text-navy dark:text-white">{date === todayStr ? "No logs yet today" : "No logs for this date"}</p>
              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400 max-w-xs mx-auto">{date === todayStr ? "Submit your active sprint check-in to earn XP and keep your streak." : "Submit a work block check-in from your dashboard or tap below."}</p>
              <div className="mt-3.5 flex justify-center">
                <Button size="sm" onClick={() => setModalOpen(true)} icon={<PlusIcon className="h-4 w-4" />}>
                  Log Work Now
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Screenshot Zoom Modal */}
      {activeScreenshotModal && (
        <div className="glass-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="glass-modal relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-gray-800 pb-2 text-white">
              <span className="text-sm font-semibold">{activeScreenshotModal.title}</span>
              <button
                onClick={() => setActiveScreenshotModal(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-800 hover:text-white"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <img
              src={activeScreenshotModal.url}
              alt="Screenshot view"
              className="max-h-[75vh] w-auto max-w-full rounded-lg object-contain mx-auto"
            />
          </div>
        </div>
      )}

      {/* Work Block Check-in Modal */}
      <CheckInModal
        open={modalOpen}
        lunchSlot={user?.lunchSlot ?? 12}
        onClose={() => setModalOpen(false)}
        onSubmitted={() => refetchLogs()}
      />

      {/* Leave Application Modal */}
      <ApplyLeaveModal
        isOpen={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        initialDate={date === 'all' ? todayStr : date}
        existingLeave={currentDayLeave}
        onSuccess={() => {
          refetchLeaves();
          refetchLogs();
        }}
      />
    </>
  );
}
