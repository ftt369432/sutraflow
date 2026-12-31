import React from 'react';
import { Mic, ArrowUp, Activity, Paperclip, Square, Clock, X, Pencil } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { RichPlusMenu } from '../components/chat/RichPlusMenu';
import { ChatModelSelector } from '../components/chat/ChatModelSelector';
import { HQWorkflowStatus } from '../components/hq/HQWorkflowStatus';
import { HQAttachmentStatus } from '../components/hq/HQAttachmentStatus';
import { AIAssistant } from '../types/ai';

interface HQCommandFooterProps {
  hqChatInput: string;
  setHqChatInput: (val: string) => void;
  activeMission: any;
  activeMissionId: string | null;
  handleSendHqMessage: (customMessage?: string) => void;
  isRecording: boolean;
  setIsRecording: (val: boolean) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleUploadClick: () => void;
  pinItem: (missionId: string, item: any) => void;
  unpinItem: (missionId: string, itemId: string) => void;
  setActiveViewportFile: (id: string | null) => void;
  isSending?: boolean;
  onStopMission?: () => void;
  activeAssistant?: AIAssistant;
  onOpenDrivesVaults?: () => void;
  pendingImages?: Array<{ name: string; mimeType: string; dataUrl: string }>;
  onAddPendingImage?: (img: { name: string; mimeType: string; dataUrl: string }) => void;
  onRemovePendingImage?: (idx: number) => void;
  queuedPrompts?: Array<{ id: string; text: string; createdAt: number }>;
  onStagePrompt?: (text: string) => void;
  onRemoveQueuedPrompt?: (id: string) => void;
  onEditQueuedPrompt?: (id: string) => void;
}

const HQCommandFooter: React.FC<HQCommandFooterProps> = ({
  hqChatInput,
  setHqChatInput,
  activeMission,
  activeMissionId,
  handleSendHqMessage,
  isRecording,
  setIsRecording,
  fileInputRef,
  handleFileChange,
  handleUploadClick,
  pinItem,
  unpinItem,
  setActiveViewportFile,
  isSending,
  onStopMission,
  activeAssistant,
  onOpenDrivesVaults,
  pendingImages = [],
  onAddPendingImage,
  onRemovePendingImage,
  queuedPrompts = [],
  onStagePrompt,
  onRemoveQueuedPrompt,
  onEditQueuedPrompt,
}) => {
  const quickActions = activeAssistant?.quickActions || [];
  const pinnedItems = activeMission?.pinnedItems || [];
  const tasksList = Object.values(activeMission?.manifestState?.tasks || {});

  const renderIcon = (iconName?: string) => {
    if (!iconName) return <LucideIcons.Zap className="h-3.5 w-3.5 text-blue-500" />;
    const formattedName = iconName
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('');
    const IconComponent = (LucideIcons as any)[formattedName] || (LucideIcons as any)[iconName];
    if (IconComponent) {
      return <IconComponent className="h-3.5 w-3.5" />;
    }
    return <LucideIcons.Zap className="h-3.5 w-3.5 text-blue-500" />;
  };

  return (
    <footer className="px-4 sm:px-6 pt-1.5 pb-3 shrink-0 bg-gradient-to-t from-[#F3F5F8] via-[#F3F5F8]/95 to-transparent dark:from-[#090B11] dark:via-[#090B11]/95 dark:to-transparent transition-colors duration-300">
      <div className="max-w-4xl mx-auto">
        <div
          className="relative group"
          onDragOver={(e) => {
            e.preventDefault();
            e.currentTarget.classList.add('scale-[1.005]');
          }}
          onDragLeave={(e) => {
            e.currentTarget.classList.remove('scale-[1.005]');
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.currentTarget.classList.remove('scale-[1.005]');
            const data = e.dataTransfer.getData('text/plain');
            if (!data) return;

            try {
              const parsed = JSON.parse(data);
              if (parsed.id) {
                if (activeMissionId) {
                  pinItem(activeMissionId, {
                    id: parsed.path || parsed.id,
                    type: parsed.isFolder || parsed.type === 'AIDriveFolder' ? 'folder' : 'file',
                    name: parsed.name || (parsed.path || parsed.id).split(/[\\/]/).pop(),
                  });
                }
                return;
              }
            } catch {}

            if (data.startsWith('[AIDriveFile]:')) {
              const raw = data.substring('[AIDriveFile]:'.length);
              const lastColon = raw.lastIndexOf(':');
              const fileId = lastColon > -1 ? raw.substring(0, lastColon) : raw;
              const fileName =
                lastColon > -1
                  ? raw.substring(lastColon + 1)
                  : fileId.split(/[\\/]/).pop() || fileId;
              if (activeMissionId) pinItem(activeMissionId, { id: fileId, type: 'file', name: fileName });
            }
          }}
        >
          <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple />

          {/* Optional Quick Actions Pills */}
          {quickActions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {quickActions.map((action) => (
                <button
                  key={action.id}
                  onClick={() => handleSendHqMessage(action.prompt)}
                  disabled={isSending}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1 bg-white/85 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-300 rounded-xl transition-all shadow-sm hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-300',
                    isSending && 'opacity-50 cursor-not-allowed pointer-events-none'
                  )}
                >
                  {renderIcon(action.icon)}
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* UNIFIED FLOATING SCULPTED COMPOSER (Zero Hard Footer Border) */}
          <div
            className={cn(
              'sutra-bento-tray rounded-[24px] px-4 pt-3 pb-2.5 transition-all duration-200',
              'focus-within:ring-2 focus-within:ring-blue-500/25 dark:focus-within:ring-blue-400/25',
              isSending && 'ring-1 ring-blue-500/25'
            )}
          >
            {/* Attached Multimodal Image Thumbnails (Vision Input for Gemini & Claude) */}
            {pendingImages.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2 px-1">
                {pendingImages.map((img, idx) => (
                  <div key={`${img.name}-${idx}`} className="relative group/img rounded-lg overflow-hidden border border-slate-200 dark:border-white/15 h-14 w-14 bg-slate-100 dark:bg-slate-900">
                    <img src={img.dataUrl} alt={img.name} className="h-full w-full object-cover" />
                    {onRemovePendingImage && (
                      <button
                        type="button"
                        onClick={() => onRemovePendingImage(idx)}
                        className="absolute top-0.5 right-0.5 h-4 w-4 rounded-full bg-black/75 text-white text-[10px] leading-none flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition cursor-pointer"
                        title="Remove image"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Staged / Queued Next Prompts (Waits for current run; preserves unfinished tasks) */}
            {queuedPrompts.length > 0 && (
              <div className="mb-2 space-y-1.5 px-1">
                {queuedPrompts.map((qp, idx) => (
                  <div
                    key={qp.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] dark:bg-amber-500/10 px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <Clock className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mr-1.5">
                          Queued #{idx + 1}
                        </span>
                        <span className="text-slate-800 dark:text-slate-100 break-words whitespace-pre-wrap">
                          {qp.text}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {onEditQueuedPrompt && (
                        <button
                          type="button"
                          onClick={() => onEditQueuedPrompt(qp.id)}
                          title="Move back to input to edit"
                          className="p-1 rounded-md text-slate-400 hover:text-blue-500 hover:bg-white/60 dark:hover:bg-white/10 transition cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      )}
                      {onRemoveQueuedPrompt && (
                        <button
                          type="button"
                          onClick={() => onRemoveQueuedPrompt(qp.id)}
                          title="Remove queued prompt"
                          className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-white/60 dark:hover:bg-white/10 transition cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Clean Borderless Textarea (Supports Ctrl+V Screenshot Paste & Staging while running) */}
            <textarea
              rows={2}
              value={hqChatInput}
              onChange={(e) => setHqChatInput(e.target.value)}
              placeholder={
                isSending
                  ? 'Agent HQ is executing... type your next prompt and press Enter to stage it.'
                  : 'Message Agent HQ... (Shift+Enter for new line, Ctrl+V to paste screenshots)'
              }
              className="w-full max-h-36 min-h-[44px] px-1.5 py-0.5 bg-transparent border-0 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-0 resize-none font-medium leading-relaxed"
              onPaste={(e) => {
                if (!onAddPendingImage) return;
                const items = Array.from(e.clipboardData?.items || []);
                for (const item of items) {
                  if (item.type.startsWith('image/')) {
                    const file = item.getAsFile();
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        const dataUrl = String(reader.result || '');
                        if (dataUrl) {
                          onAddPendingImage({
                            name: file.name || `screenshot_${Date.now()}.png`,
                            mimeType: file.type,
                            dataUrl
                          });
                        }
                      };
                      reader.readAsDataURL(file);
                    }
                  }
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  const trimmed = hqChatInput.trim();
                  if (!trimmed) return;
                  if (isSending && onStagePrompt) {
                    onStagePrompt(trimmed);
                  } else {
                    handleSendHqMessage();
                  }
                }
              }}
            />

            {/* Integrated Bottom Controls Bar Inside Composer */}
            <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-white/[0.06] flex items-center justify-between gap-2 flex-wrap">
              {/* Left Tools: +, Model Selector, Workflow & Pinned */}
              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                <RichPlusMenu
                  onUploadClick={handleUploadClick}
                  onOpenDrivesVaults={onOpenDrivesVaults}
                  triggerClassName="h-8 w-8 rounded-xl bg-slate-100/80 dark:bg-white/[0.05] hover:bg-blue-50 dark:hover:bg-blue-500/15 border border-slate-200/70 dark:border-white/[0.08] flex items-center justify-center text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-300 transition-all"
                />

                <ChatModelSelector />

                {activeMission && tasksList.length > 0 && (
                  <div className="flex items-center gap-1 px-2 py-0.5 bg-slate-100/70 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.06] rounded-xl">
                    <Activity className="h-3 w-3 text-slate-400" />
                    <HQWorkflowStatus
                      tasks={tasksList as any}
                      onTaskClick={(id) => setActiveViewportFile(id)}
                    />
                  </div>
                )}

                {pinnedItems.length > 0 && (
                  <div className="flex items-center gap-1 px-2 py-0.5 bg-slate-100/70 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.06] rounded-xl">
                    <Paperclip className="h-3 w-3 text-slate-400" />
                    <HQAttachmentStatus
                      items={pinnedItems}
                      onUnpin={(id) => unpinItem(activeMission!.id, id)}
                      onItemClick={(id) => setActiveViewportFile(id)}
                    />
                  </div>
                )}
              </div>

              {/* Right Actions: Mic + Crisp Send / Stop Button */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsRecording(!isRecording)}
                  title={isRecording ? 'Stop Voice Input' : 'Voice Input'}
                  className={cn(
                    'h-9 w-9 flex items-center justify-center rounded-xl transition-all',
                    isRecording
                      ? 'bg-red-500 text-white animate-pulse shadow-sm'
                      : 'text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                  )}
                >
                  <Mic className="h-4 w-4" />
                </button>

                {isSending && hqChatInput.trim() && onStagePrompt && (
                  <Button
                    size="sm"
                    title="Stage prompt to run right after current execution finishes"
                    onClick={() => onStagePrompt(hqChatInput.trim())}
                    className="h-9 px-3 bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white rounded-xl text-xs font-semibold gap-1 shadow-[0_4px_12px_-2px_rgba(245,158,11,0.45)] cursor-pointer"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Stage</span>
                  </Button>
                )}

                <Button
                  size="icon"
                  title={isSending ? 'Stop / Pause Execution' : 'Send Message'}
                  onClick={isSending ? onStopMission : () => handleSendHqMessage()}
                  className={cn(
                    'h-9 w-9 text-white rounded-xl transition-all duration-200',
                    isSending
                      ? 'bg-gradient-to-br from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 shadow-[0_4px_14px_-2px_rgba(225,29,72,0.5)] cursor-pointer'
                      : 'bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 shadow-[0_4px_14px_-2px_rgba(37,99,235,0.45)] disabled:shadow-none disabled:from-slate-200 disabled:via-slate-200 disabled:to-slate-300 disabled:text-slate-400 dark:disabled:from-slate-800 dark:disabled:via-slate-800 dark:disabled:to-slate-800 dark:disabled:text-slate-500'
                  )}
                  disabled={isSending ? !onStopMission : !hqChatInput.trim()}
                >
                  {isSending ? (
                    <Square className="h-4 w-4 fill-current" />
                  ) : (
                    <ArrowUp className="h-4.5 w-4.5 stroke-[2.5]" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default HQCommandFooter;
