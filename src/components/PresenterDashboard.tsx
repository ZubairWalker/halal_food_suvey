import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  RefreshCw,
  Download,
  Trash2,
  ArrowLeft,
  Users,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { AnalyticsData, QuestionBreakdownItem } from '../types/survey.ts';
import { sounds } from '../utils/audio.ts';

interface PresenterDashboardProps {
  onBackToSurvey: () => void;
  isAdmin: boolean;
  adminKey: string;
}

export const PresenterDashboard: React.FC<PresenterDashboardProps> = ({
  onBackToSurvey,
  isAdmin,
  adminKey,
}) => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [error, setError] = useState<string | null>(null);

  // Reset confirmation state
  const [showResetModal, setShowResetModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const fetchStats = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await fetch('/api/survey/stats', {
        headers: adminKey ? { 'x-admin-key': adminKey } : undefined,
      });
      if (!res.ok) throw new Error('Failed to fetch statistics');
      const json: AnalyticsData = await res.json();
      setData(json);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      console.error('Error fetching statistics:', err);
      setError('Unable to load live results.');
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, [adminKey]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Polling every 4 seconds when autoRefresh is active
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchStats(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchStats]);

  const handleExportCsv = async () => {
    if (!adminKey || isExporting) return;
    setIsExporting(true);
    setError(null);
    try {
      const res = await fetch('/api/survey/export.csv', {
        headers: { 'x-admin-key': adminKey },
      });
      if (!res.ok) {
        throw new Error('Failed to export CSV');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'halal_survey_responses.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      sounds.playSelect();
    } catch (err) {
      console.error('Failed to export CSV:', err);
      setError('Could not export CSV. Please verify your presenter session.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleResetData = async () => {
    setIsResetting(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Admin authorization failed');
      }

      setShowResetModal(false);
      setResetSuccess(true);
      sounds.playSelect();
      await fetchStats();
      setTimeout(() => setResetSuccess(false), 4000);
    } catch (err) {
      console.error('Failed to reset survey data:', err);
      setShowResetModal(false);
      setError(err instanceof Error ? err.message : 'Could not reset survey data.');
    } finally {
      setIsResetting(false);
    }
  };

  const total = data?.totalResponses || 0;

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 pb-12">
      {/* Top Header & Quiet Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EAEAEA] dark:border-slate-800">
        <div>
          <button
            type="button"
            onClick={() => {
              sounds.playBack();
              onBackToSurvey();
            }}
            className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors mb-2 cursor-pointer font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Survey</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#111827] dark:text-slate-50">
            Live Survey Analytics
          </h1>
          <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">
            Real-time aggregate data from live presentation participants.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-colors cursor-pointer ${
              autoRefresh
                ? 'bg-[#F0FDF4] dark:bg-emerald-950/40 text-[#059669] dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                : 'bg-gray-50 dark:bg-slate-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-slate-700'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${autoRefresh ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
            <span>{autoRefresh ? 'Live' : 'Paused'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isExporting}
            className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                sounds.playSelect();
                setShowResetModal(true);
              }}
              className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Data</span>
            </button>
          )}
        </div>
      </div>

      {resetSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>All survey responses were successfully cleared. The dataset is now fresh.</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-200">
          {error}
        </div>
      )}

      {/* 4 Quiet High-Level Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-[#EAEAEA] dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-gray-500 dark:text-slate-400 mb-1">Total Submissions</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#111827] dark:text-slate-50">
            {total}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-[#EAEAEA] dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-gray-500 dark:text-slate-400 mb-1">Higher Price Perception</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#111827] dark:text-slate-50">
            {data?.keyHighlights.pricePerceptionHighRatio ?? 0}%
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-[#EAEAEA] dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-gray-500 dark:text-slate-400 mb-1">Halal Consumer Share</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#111827] dark:text-slate-50">
            {data?.keyHighlights.halalNeedRatio ?? 0}%
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-[#EAEAEA] dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs text-gray-500 dark:text-slate-400 mb-1">Menu Photo Willingness</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#111827] dark:text-slate-50">
            {data?.keyHighlights.menuPhotoWillingnessRatio ?? 0}%
          </div>
        </div>
      </div>

      {/* Zero State if empty */}
      {total === 0 && !loading && (
        <div className="bg-white dark:bg-slate-900 border border-[#EAEAEA] dark:border-slate-800 rounded-xl p-8 text-center">
          <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-500 mx-auto flex items-center justify-center mb-3">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-[#111827] dark:text-slate-200 mb-1">
            No survey responses recorded yet
          </h3>
          <p className="text-xs text-gray-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
            Participants can now submit responses using the public survey view.
          </p>
          <button
            type="button"
            onClick={() => {
              sounds.playNext();
              onBackToSurvey();
            }}
            className="px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-medium transition-colors cursor-pointer"
          >
            Switch to Survey
          </button>
        </div>
      )}

      {/* Question Breakdown Bars */}
      {total > 0 && data?.breakdowns && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400">
            <span className="font-medium">Question Breakdown</span>
            <span className="font-mono text-[11px]">Updated {lastUpdated.toLocaleTimeString()}</span>
          </div>

          <div className="space-y-4">
            {data.breakdowns.map((item: QuestionBreakdownItem) => {
              const maxCount = Math.max(...item.options.map((o) => o.count), 0);

              return (
                <div
                  key={item.questionNumber}
                  className="bg-white dark:bg-slate-900 border border-[#EAEAEA] dark:border-slate-800 rounded-xl p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <h3 className="text-sm font-semibold text-[#111827] dark:text-slate-100 leading-snug">
                      <span className="text-gray-400 dark:text-slate-500 font-mono text-xs mr-2">
                        {item.questionNumber}.
                      </span>
                      {item.title}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-gray-400 shrink-0">
                      {item.totalAnswered} votes
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {item.options.map((opt) => {
                      const isLeader = opt.count > 0 && opt.count === maxCount;

                      return (
                        <div key={opt.label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span
                              className={`font-medium ${
                                isLeader
                                  ? 'text-[#059669] dark:text-emerald-400'
                                  : 'text-gray-700 dark:text-slate-300'
                              }`}
                            >
                              {opt.label}
                            </span>
                            <div className="flex items-center gap-1.5 font-mono tabular-nums text-xs">
                              <span className="text-gray-400">({opt.count})</span>
                              <span
                                className={`font-semibold ${
                                  isLeader
                                    ? 'text-[#059669] dark:text-emerald-400'
                                    : 'text-gray-600 dark:text-slate-400'
                                }`}
                              >
                                {opt.percentage}%
                              </span>
                            </div>
                          </div>

                          <div className="w-full h-1.5 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <motion.div
                              className={`h-full rounded-full ${
                                isLeader
                                  ? 'bg-[#059669]'
                                  : 'bg-gray-300 dark:bg-slate-600'
                              }`}
                              initial={{ width: 0 }}
                              animate={{ width: `${opt.percentage}%` }}
                              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Admin Reset Modal Confirmation */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-[#EAEAEA] dark:border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 mx-auto flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <h3 className="text-base font-semibold text-[#111827] dark:text-slate-100 text-center mb-2">
              Reset Survey Responses?
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 text-center mb-6 leading-relaxed">
              This will permanently delete all submitted audience responses and reset live charts to 0 for a new presentation.
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                disabled={isResetting}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 text-xs font-medium hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetData}
                disabled={isResetting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                {isResetting ? 'Purging...' : 'Yes, Delete All'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
