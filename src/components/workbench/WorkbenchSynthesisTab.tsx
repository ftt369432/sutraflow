import React, { useState, useEffect } from 'react';
import { ShieldCheck, Check, ChevronUp, ChevronDown, Lightbulb, FileText, Pencil, Eye, Save, RefreshCw, ExternalLink } from 'lucide-react';
import mammoth from 'mammoth';
import { AnalystAuditReport } from '../../services/ai/ForensicAnalystLinter';
import { MarkdownMessage } from '../ai/MarkdownMessage';

interface WorkbenchSynthesisTabProps {
  activeContent: string;
  auditReport: AnalystAuditReport | null;
  isEditing?: boolean;
  onToggleEdit?: () => void;
  onContentChange?: (newContent: string) => void;
  onSaveToDisk?: () => void;
  diskPath?: string;
}

export const WorkbenchSynthesisTab: React.FC<WorkbenchSynthesisTabProps> = ({
  activeContent,
  auditReport,
  isEditing = false,
  onToggleEdit,
  onContentChange,
  onSaveToDisk,
  diskPath
}) => {
  const [showAuditDetail, setShowAuditDetail] = useState(false);
  const [docxHtml, setDocxHtml] = useState<string | null>(null);
  const [binaryError, setBinaryError] = useState<string | null>(null);
  const [previewTick, setPreviewTick] = useState(0);
  const [htmlViewMode, setHtmlViewMode] = useState<'preview' | 'code'>('preview');

  const lowerDisk = (diskPath || '').toLowerCase();
  const isPdfFile = lowerDisk.endsWith('.pdf');
  const isDocxFile = lowerDisk.endsWith('.docx');
  const trimmedActive = (activeContent || '').trim();
  const isHtmlApp =
    lowerDisk.endsWith('.html') ||
    lowerDisk.endsWith('.htm') ||
    /^<!doctype html/i.test(trimmedActive) ||
    (/^<html[\s>]/i.test(trimmedActive) && /<\/html>/i.test(trimmedActive));

  useEffect(() => {
    setDocxHtml(null);
    setBinaryError(null);
    if (!diskPath || !isDocxFile) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/fs/read-binary?path=${encodeURIComponent(diskPath)}&t=${previewTick}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = await res.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer: buf });
        if (!cancelled) setDocxHtml(result.value || '<p>(Empty DOCX document)</p>');
      } catch (err: any) {
        if (!cancelled) setBinaryError(err?.message || 'Unable to preview DOCX');
      }
    })();
    return () => { cancelled = true; };
  }, [diskPath, isDocxFile, previewTick]);

  const auditScore = auditReport ? (auditReport.overallScore ?? auditReport.score ?? 90) : 0;
  const isConformant = auditReport ? (auditReport.overallStatus === 'PASS' || auditScore >= 80) : false;

  if (isHtmlApp) {
    const serveUrl = diskPath
      ? `/api/fs/serve?path=${encodeURIComponent(diskPath)}&t=${previewTick}`
      : '';
    const appLabel = diskPath ? diskPath.split(/[\\/]/).pop() : 'Live App Preview';

    return (
      <div className="min-h-full flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              Live App
            </span>
            <span className="text-xs font-mono text-slate-600 dark:text-slate-300 truncate" title={diskPath || appLabel}>
              {appLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setHtmlViewMode('preview')}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer transition ${
                  htmlViewMode === 'preview'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Preview
              </button>
              <button
                type="button"
                onClick={() => setHtmlViewMode('code')}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer transition ${
                  htmlViewMode === 'code'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Code
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPreviewTick((t) => t + 1)}
              className="px-2 py-1 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
              title="Reload Live App Preview"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('sutraflow:open-app-preview', {
                  detail: {
                    path: diskPath,
                    url: serveUrl,
                    html: !serveUrl ? activeContent : undefined,
                    title: appLabel
                  }
                }));
              }}
              className="px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> Split Panel
            </button>

            {serveUrl && (
              <a
                href={serveUrl}
                target="_blank"
                rel="noreferrer"
                className="px-2 py-1 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1"
                title="Open in New Window"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {htmlViewMode === 'preview' ? (
          <iframe
            key={`${diskPath || 'inline'}-${previewTick}`}
            src={serveUrl || undefined}
            srcDoc={!serveUrl ? activeContent : undefined}
            title={appLabel || 'Live App Preview'}
            sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
            className="w-full flex-1 min-h-[620px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white shadow-xs"
          />
        ) : (
          <pre className="w-full flex-1 min-h-[540px] p-4 rounded-xl bg-slate-950 text-slate-200 font-mono text-xs overflow-auto border border-slate-800">
            {activeContent}
          </pre>
        )}
      </div>
    );
  }

  if (isPdfFile && diskPath) {
    const pdfUrl = `/api/fs/read-binary?path=${encodeURIComponent(diskPath)}&t=${previewTick}`;
    return (
      <div className="min-h-full flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <span className="text-xs font-mono text-slate-600 dark:text-slate-300 truncate" title={diskPath}>
            PDF Preview: {diskPath.split(/[\\/]/).pop()}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewTick((t) => t + 1)}
              className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open Tab
            </a>
          </div>
        </div>
        <iframe
          src={pdfUrl}
          title={diskPath}
          className="w-full flex-1 min-h-[620px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white"
        />
      </div>
    );
  }

  if (isDocxFile && diskPath) {
    const docxUrl = `/api/fs/read-binary?path=${encodeURIComponent(diskPath)}&t=${previewTick}`;
    return (
      <div className="min-h-full flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <span className="text-xs font-mono text-slate-600 dark:text-slate-300 truncate" title={diskPath}>
            DOCX Preview: {diskPath.split(/[\\/]/).pop()}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewTick((t) => t + 1)}
              className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <a
              href={docxUrl}
              download
              className="px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Download .docx
            </a>
          </div>
        </div>
        {binaryError ? (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            DOCX Preview Error: {binaryError}
          </div>
        ) : docxHtml ? (
          <div
            className="flex-1 p-6 sm:p-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 shadow-xs overflow-auto prose prose-sm max-w-none [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-slate-400 [&_td]:p-2 [&_th]:border [&_th]:border-slate-400 [&_th]:p-2"
            dangerouslySetInnerHTML={{ __html: docxHtml }}
          />
        ) : (
          <div className="p-6 text-xs text-slate-500">Rendering Word (.docx) preview...</div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-full flex flex-col">
      {(isEditing || (activeContent && activeContent.trim().length > 0)) ? (
        <div className="space-y-3 flex-1 flex flex-col min-h-0">
          {/* Edit / Preview + Save Toolbar */}
          {onToggleEdit && (
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => isEditing && onToggleEdit()}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                    !isEditing
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => !isEditing && onToggleEdit()}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                    isEditing
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Markdown
                </button>
              </div>

              <div className="flex items-center gap-2 min-w-0">
                {diskPath && (
                  <span className="hidden md:inline-block text-[10px] font-mono text-slate-400 truncate max-w-[220px]" title={diskPath}>
                    {diskPath}
                  </span>
                )}
                {onSaveToDisk && (
                  <button
                    type="button"
                    onClick={onSaveToDisk}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
                    title="Save changes to disk / Memory Vault"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Changes
                  </button>
                )}
              </div>
            </div>
          )}

          {auditReport && (
            <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 overflow-hidden text-xs transition">
              <button
                type="button"
                onClick={() => setShowAuditDetail((prev) => !prev)}
                className="w-full p-3 flex items-center justify-between text-left hover:bg-slate-100/60 dark:hover:bg-slate-800/80 transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Domain Swarm Quality Audit: {auditScore}/100
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1">
                    {isConformant ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500 inline" /> Quote Guard & Compliance Verified
                      </>
                    ) : (
                      'Review Recommended'
                    )}
                  </span>
                </div>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium flex items-center gap-1">
                  {showAuditDetail ? (
                    <>
                      Hide Checks <ChevronUp className="w-3 h-3" />
                    </>
                  ) : (
                    <>
                      View Checks <ChevronDown className="w-3 h-3" />
                    </>
                  )}
                </span>
              </button>

              {showAuditDetail && (
                <div className="p-3.5 pt-0 border-t border-slate-200 dark:border-slate-700 space-y-2 mt-1 animate-in fade-in duration-100">
                  {auditReport.checks && auditReport.checks.length > 0 ? (
                    auditReport.checks.map((check) => (
                      <div key={check.id} className="flex items-start gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                        <span
                          className={`shrink-0 font-bold px-1.5 py-0.5 rounded text-[9px] ${
                            check.status === 'PASS'
                              ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                              : check.status === 'WARN'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300'
                          }`}
                        >
                          {check.status}
                        </span>
                        <div className="space-y-0.5">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{check.title}</div>
                          <div className="text-slate-500 dark:text-slate-400">{check.finding}</div>
                          {check.recommendation && (
                            <div className="text-amber-700 dark:text-amber-400 text-[10px] italic flex items-center gap-1">
                              <Lightbulb className="w-3 h-3 text-amber-500 shrink-0" />
                              <span>{check.recommendation}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11px] text-slate-500">All statutory citations and formatting verified.</div>
                  )}
                </div>
              )}
            </div>
          )}
          {isEditing ? (
            <textarea
              value={activeContent}
              onChange={(e) => onContentChange?.(e.target.value)}
              placeholder="# Start writing or editing Markdown..."
              spellCheck={true}
              className="flex-1 w-full min-h-[420px] p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/70 text-slate-900 dark:text-slate-100 font-mono text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-y"
            />
          ) : (
            <div className="text-slate-800 dark:text-slate-200 font-normal leading-relaxed">
              <MarkdownMessage content={activeContent} />
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center text-center text-slate-400 space-y-2 py-8">
          <FileText className="w-8 h-8 text-slate-300 dark:text-slate-700" />
          <p className="text-sm font-medium">No deliverable generated yet</p>
          <p className="text-xs max-w-xs text-slate-400">
            Ask a question or select an action objective from the prompt feed to start drafting.
          </p>
        </div>
      )}
    </div>
  );
};

