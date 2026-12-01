import React, { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api-client';
import { AlertTriangle, CheckCircle2, Lock } from '../lib/icons';

interface AiReportPanelProps {
  versionId: string;
  role: 'REVIEWER' | 'MODERATOR';
  refreshTrigger?: any;
}

export const AiReportPanel: React.FC<AiReportPanelProps> = ({
  versionId,
  role,
  refreshTrigger,
}) => {
  const [reportData, setReportData] = useState<any>(null);
  const [lockedReason, setLockedReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!versionId) return;
    let cancelled = false;
    setLoading(true);
    setLockedReason(null);
    const endpoint =
      role === 'REVIEWER'
        ? `/ai/reports/${versionId}/reviewer`
        : `/ai/reports/${versionId}/moderator`;

    apiRequest<any>(endpoint)
      .then((res) => {
        if (!cancelled) setReportData(res.data || null);
      })
      .catch((err: any) => {
        if (!cancelled) {
          setReportData(null);
          setLockedReason(err.message || 'AI report unavailable');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [versionId, role, refreshTrigger]);

  if (loading) {
    return (
      <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-500">
        Checking AI Review Report...
      </div>
    );
  }

  if (lockedReason) {
    return (
      <div className="p-3 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-900 flex items-center gap-2">
        <Lock className="w-4 h-4 shrink-0 text-amber-700" />
        <span>{lockedReason}</span>
      </div>
    );
  }

  if (!reportData) return null;

  const flags = reportData.report?.flags || [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
          {reportData.hasHighFlag ? (
            <AlertTriangle className="w-4 h-4 text-red-600" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          )}
          AI Review Report ({reportData.modelId} @ {reportData.modelVersion})
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          Template {reportData.promptTemplateVersion} • Runs: {reportData.report?.runCount ?? 1}
        </span>
      </div>
      <p className="text-xs text-slate-700">{reportData.report?.summary}</p>
      <div className="flex flex-wrap gap-2 text-[11px]">
        <span className="px-2 py-0.5 rounded bg-white border border-slate-200">
          AI Median Difficulty: {reportData.report?.medianDifficulty ?? '-'}
        </span>
        <span className="px-2 py-0.5 rounded bg-white border border-slate-200">
          AI Median Time: {reportData.report?.medianTimeSeconds ?? '-'}s
        </span>
        {reportData.keyMismatch && (
          <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-semibold">
            KEY_MISMATCH
          </span>
        )}
        {reportData.unstableAnswers && (
          <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-semibold">
            UNSTABLE_ANSWER
          </span>
        )}
      </div>
      {flags.length > 0 && (
        <ul className="space-y-1 pt-1">
          {flags.map((f: any, idx: number) => (
            <li
              key={idx}
              className={`text-xs px-2.5 py-1.5 rounded border ${
                f.severity === 'HIGH'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : f.severity === 'MEDIUM'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <strong>
                [{f.severity}] {f.code}:
              </strong>{' '}
              {f.summary}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
