import React from 'react';
import { ChevronLeft, Layers, Mail, Plus, Tag } from 'lucide-react';
import { Button } from '../ui/Button';
import { EmailFolders } from './EmailFolders';
import { GmailLabel } from './GoogleTagsManager';
import { EmailAccount } from '../../services/email/types';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';

interface EmailPageSidebarProps {
  accounts: EmailAccount[];
  selectedAccountId: string | null;
  folders: any[];
  currentFolderId: string;
  labels: GmailLabel[];
  onSelectFolder: (folderId: string) => void;
  onSelectAccount?: (accountId: string) => void;
  onCreateFolder: () => void;
  onOpenCompose: () => void;
  onDropEmailsToFolder: (folderId: string, emailIds: string[]) => void;
  onCollapse?: () => void;
  width?: number;
}

export const EmailPageSidebar: React.FC<EmailPageSidebarProps> = ({
  accounts,
  selectedAccountId,
  folders,
  currentFolderId,
  labels,
  onSelectFolder,
  onSelectAccount,
  onCreateFolder,
  onOpenCompose,
  onDropEmailsToFolder,
  onCollapse,
  width,
}) => {
  const currentAccount = accounts.find((acc) => acc.id === selectedAccountId);

  return (
    <div
      style={width ? { width: `${width}px`, minWidth: '180px', maxWidth: '450px' } : undefined}
      className={cn(
        "border-r border-gray-200 dark:border-gray-700 flex flex-col overflow-y-auto bg-gray-50/50 dark:bg-gray-900/50 shrink-0",
        !width && "w-64"
      )}
    >
      <div className="p-3 flex items-center gap-2">
        <Button
          variant="primary"
          className="flex-1 gap-2 text-sm py-2"
          onClick={onOpenCompose}
        >
          <Plus className="h-4 w-4" />
          Compose
        </Button>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            title="Collapse Email Folders panel"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Mailboxes Switcher: All Inboxes + Individual Accounts */}
      {accounts.length > 0 && onSelectAccount && (
        <div className="px-3 pb-2.5 border-b border-gray-200/80 dark:border-gray-700/80 space-y-1">
          <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Mailboxes ({accounts.length})
          </div>
          {accounts.length > 1 && (
            <button
              type="button"
              onClick={() => onSelectAccount('ALL_INBOXES')}
              className={cn(
                'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer',
                selectedAccountId === 'ALL_INBOXES'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              )}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">All Inboxes</span>
              </span>
              <span className={cn(
                'text-[10px] px-1.5 py-0.2 rounded-full font-bold',
                selectedAccountId === 'ALL_INBOXES'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              )}>
                {accounts.length}
              </span>
            </button>
          )}
          {accounts.map((acc, idx) => {
            const isActive = selectedAccountId === acc.id;
            const dotColors = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-purple-500'];
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => onSelectAccount(acc.id)}
                className={cn(
                  'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer text-left',
                  isActive
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold shadow-2xs border border-slate-200/80 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
                )}
                title={acc.email}
              >
                <span className={cn('w-2 h-2 rounded-full shrink-0', dotColors[idx % dotColors.length])} />
                <span className="truncate flex-1">{acc.email}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Folders Section */}
      {selectedAccountId && (
        <div className="px-3 pt-2 pb-2 flex-1">
          <EmailFolders
            folders={folders || []}
            selectedFolder={currentFolderId}
            onSelectFolder={onSelectFolder}
            onCreateFolder={onCreateFolder}
            unreadCounts={{}}
            onDropEmails={onDropEmailsToFolder}
          />
        </div>
      )}

      {/* Labels - Compact collapsed section */}
      {selectedAccountId && labels.length > 0 && (
        <div className="p-2 border-t border-gray-200 dark:border-gray-700">
          <details className="group">
            <summary className="flex items-center justify-between cursor-pointer text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hover:text-gray-700 dark:hover:text-gray-300">
              <span>Labels ({labels.length})</span>
              <Tag className="h-3 w-3 transition-transform group-open:rotate-90" />
            </summary>
            <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
              {labels.slice(0, 10).map((label) => (
                <button
                  key={label.id}
                  onClick={() => toast.info('Label filtering not yet implemented')}
                  className="w-full flex items-center justify-between p-1.5 text-xs rounded hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${label.color ? '' : 'bg-gray-400'}`}
                      {...(label.color && { style: { backgroundColor: label.color } })}
                    />
                    <span className="truncate">{label.name}</span>
                  </div>
                  {label.messagesUnread && label.messagesUnread > 0 && (
                    <span className="bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 px-1 py-0.5 rounded-full text-xs">
                      {label.messagesUnread}
                    </span>
                  )}
                </button>
              ))}
              {labels.length > 10 && (
                <div className="text-xs text-gray-400 p-1">
                  +{labels.length - 10} more labels
                </div>
              )}
            </div>
          </details>
        </div>
      )}

      {/* Account info - compact */}
      {selectedAccountId && (
        <div className="p-2 border-t border-gray-200 dark:border-gray-700 mt-auto">
          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <Mail className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {selectedAccountId === 'ALL_INBOXES'
                ? `All Inboxes (${accounts.length} accounts)`
                : (currentAccount?.email || '')}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
