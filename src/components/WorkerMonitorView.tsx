import { Play, RotateCcw } from 'lucide-react';
import type { UiLocale, WorkerStateSnapshot } from '../types';
import {
  formatLocaleTime,
  localizeSourceLabel,
  localizeWorkerLogMessage,
  localizeWorkerName,
  localizeWorkerSlot,
  UI_TRANSLATIONS,
} from '../utils/i18n';

interface WorkerMonitorViewProps {
  snapshot: WorkerStateSnapshot | null;
  sseConnected: boolean;
  locale: UiLocale;
  batchSize: number;
  onBatchSizeChange: (size: number) => void;
  onTriggerCrawl: (batchSize: number) => void;
  onResetToday: () => void;
}

export function WorkerMonitorView({
  snapshot,
  sseConnected,
  locale,
  batchSize,
  onBatchSizeChange,
  onTriggerCrawl,
  onResetToday,
}: WorkerMonitorViewProps) {
  const t = UI_TRANSLATIONS[locale];

  if (!snapshot) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
        {t.monitorConnecting}
      </div>
    );
  }

  const isRunning = snapshot.status === 'running';
  const pct =
    snapshot.totalInBatch > 0
      ? Math.min(100, Math.round((snapshot.processedInBatch / snapshot.totalInBatch) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">{t.monitorTitle}</h1>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
              <span
                className={`w-2 h-2 rounded-full ${
                  sseConnected ? (isRunning ? 'bg-blue-600 animate-pulse' : 'bg-emerald-600') : 'bg-amber-500'
                }`}
                aria-hidden="true"
              />
              <span>{sseConnected ? t.sseConnected : t.sseReconnecting}</span>
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">{t.monitorSubtitle}</p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full lg:w-auto shrink-0">
          <label className="flex-1 sm:flex-initial min-w-0 flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap">
            <span className="shrink-0">{t.batchLabel}</span>
            <select
              aria-label={t.batchAriaLabel}
              value={batchSize}
              onChange={(e) => onBatchSizeChange(Number(e.target.value))}
              disabled={isRunning}
              className="w-full min-w-0 sm:w-auto px-2.5 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <option value={20}>{t.batchOption20}</option>
              <option value={5}>{t.batchOption5}</option>
            </select>
          </label>

          <button
            type="button"
            onClick={onResetToday}
            disabled={isRunning}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.resetDayBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => onTriggerCrawl(batchSize)}
            disabled={isRunning}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isRunning ? t.forceRunningBtn : t.forceRunBtn}</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">{t.serviceStatusLabel}</div>
          <div className="mt-1.5 text-lg font-semibold text-slate-900">
            {snapshot.status === 'running'
              ? t.serviceStatusRunning
              : snapshot.status === 'error'
                ? t.serviceStatusError
                : t.serviceStatusIdle}
          </div>
          <div className="mt-1 text-xs font-mono text-slate-500 tabular-nums">
            {t.nextRunPrefix} {formatLocaleTime(snapshot.nextScheduledRunAt, locale)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {t.processedTodayLabel} ({snapshot.dailyProgress.crawlDate})
          </div>
          <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-slate-900">
            {snapshot.dailyProgress.processedTodayCount} {t.gamesCountUnit}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {t.newReleasesLabel} {snapshot.dailyProgress.newReleasesDone ? t.newReleasesDone : t.newReleasesQueued} ·{' '}
            {t.seeAllPageShort} {snapshot.dailyProgress.nextBrowsePage}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">{t.currentBatchLabel}</div>
          <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-slate-900">
            {snapshot.processedInBatch} / {snapshot.totalInBatch}
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
            +{snapshot.createdCount} {t.batchCreatedUnit} · {snapshot.updatedCount} {t.batchUpdatedUnit} ·{' '}
            {snapshot.errorCount} {t.batchErrorsUnit}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">{t.totalGamesLabel}</div>
          <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-slate-900">
            {snapshot.totalGamesInDb}
          </div>
          <div
            className="mt-1 text-xs text-slate-500 truncate"
            title={localizeSourceLabel(snapshot.sourceLabel, locale)}
          >
            {t.sourcePrefix} {localizeSourceLabel(snapshot.sourceLabel, locale)}
          </div>
        </div>
      </div>

      {/* Active Batch Progress */}
      {(isRunning || snapshot.processedInBatch > 0) && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="font-medium text-slate-900">
              {isRunning
                ? `${t.processingPrefix} ${snapshot.currentGameTitle || t.fetchingGameList}`
                : t.lastRunCompleted}
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-600">{pct}%</span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {/* Worker Slots */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {snapshot.workers.map((w) => {
          const localized = localizeWorkerSlot(w, locale);
          return (
            <div key={w.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">{localized.name}</span>
                <span
                  className={`text-xs font-mono font-medium ${
                    w.state === 'busy'
                      ? 'text-blue-600'
                      : w.state === 'error'
                        ? 'text-red-600'
                        : 'text-slate-500'
                  }`}
                >
                  {w.state === 'busy' ? t.workerBusy : w.state === 'error' ? t.workerError : t.workerIdle}
                </span>
              </div>
              <div className="text-xs text-slate-500">{localized.role}</div>
              <div className="text-xs font-mono text-slate-700 truncate pt-1 border-t border-slate-100">
                {localized.currentTask}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Event Log + Run History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col min-w-0">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">{t.eventStreamTitle}</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {snapshot.logs.length} {t.logEntriesSuffix}
            </span>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 font-mono text-xs">
            {snapshot.logs.map((log) => (
              <div
                key={log.id}
                className="px-4 sm:px-5 py-2.5 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-3 min-w-0"
              >
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-slate-400 tabular-nums shrink-0">
                    {formatLocaleTime(log.timestamp, locale)}
                  </span>
                  <span
                    className={`shrink-0 font-medium ${
                      log.level === 'error'
                        ? 'text-red-600'
                        : log.level === 'warn'
                          ? 'text-amber-600'
                          : log.level === 'success'
                            ? 'text-emerald-600'
                            : 'text-blue-600'
                    }`}
                  >
                    [{localizeWorkerName(log.workerName, locale)}]
                  </span>
                </div>
                <span className="text-slate-700 break-words min-w-0">
                  {localizeWorkerLogMessage(log.message, locale)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden min-w-0">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">{t.runHistoryTitle}</h2>
          </div>
          {snapshot.recentRuns.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500 bg-slate-50/70">
                    <th className="py-2 px-3 sm:px-4">{t.historyColTime}</th>
                    <th className="py-2 px-2 sm:px-3">{t.historyColTrigger}</th>
                    <th className="py-2 px-2 sm:px-3 text-right">{t.historyColGames}</th>
                    <th className="py-2 px-3 sm:px-4 text-right">{t.historyColStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {snapshot.recentRuns.map((run) => (
                    <tr key={run.id}>
                      <td className="py-2.5 px-3 sm:px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatLocaleTime(run.startedAt, locale)}
                      </td>
                      <td className="py-2.5 px-2 sm:px-3 text-slate-700 whitespace-nowrap">
                        {run.trigger === 'manual' ? t.triggerManual : t.triggerScheduled}
                      </td>
                      <td className="py-2.5 px-2 sm:px-3 text-right font-mono tabular-nums text-slate-800">
                        {run.processedCount}
                      </td>
                      <td className="py-2.5 px-3 sm:px-4 text-right font-medium text-slate-700 whitespace-nowrap">
                        {run.status === 'running'
                          ? t.runStatusRunning
                          : run.status === 'completed'
                            ? t.runStatusDone
                            : t.runStatusFailed}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-xs text-slate-500">{t.runHistoryEmpty}</div>
          )}
        </section>
      </div>
    </div>
  );
}
