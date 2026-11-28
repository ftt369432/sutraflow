import React, { useState } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { 
  Star, 
  StarOff, 
  Paperclip, 
  Calendar, 
  Tag,
  Clock,
  Flag,
  Archive,
  Trash2,
  Reply,
  Zap,
  FolderInput
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { EmailMessage, EmailFolder } from '../../services/email/types';
import { Badge } from '../ui/Badge';
import { formatDistanceToNow } from 'date-fns';
import type { EmailRowIntelligence } from './InboxTriageBar';

interface DraggableEmailItemProps {
  email: EmailMessage;
  isSelected: boolean;
  onSelect: (emailId: string, isSelected: boolean) => void;
  onClick: (email: EmailMessage) => void;
  onStar: (emailId: string) => void;
  onArchive: (emailId: string) => void;
  onDelete: (emailId: string) => void;
  onDrop?: (emailIds: string[], targetFolderId: string) => void;
  intelligence?: EmailRowIntelligence;
  onQuickDocket?: (email: EmailMessage, dateIso: string, dateLabel: string) => void;
  onQuickMove?: (email: EmailMessage, targetFolder: string) => void;
  onDraftReply?: (email: EmailMessage) => void;
  onSendToHQ?: (email: EmailMessage) => void;
  showTags?: boolean;
  className?: string;
}

interface DragItem {
  type: 'EMAIL';
  emailIds: string[];
}

export function DraggableEmailItem({
  email,
  isSelected,
  onSelect,
  onClick,
  onStar,
  onArchive,
  onDelete,
  onDrop,
  intelligence,
  onQuickDocket,
  onQuickMove,
  onDraftReply,
  onSendToHQ,
  showTags = true,
  className
}: DraggableEmailItemProps) {
  const [isDragging, setIsDragging] = useState(false);

  // Drag functionality
  const [{ opacity }, drag] = useDrag({
    type: 'EMAIL',
    item: (): DragItem => {
      setIsDragging(true);
      return {
        type: 'EMAIL',
        emailIds: isSelected ? [email.id] : [email.id] // For now, just drag the single email
      };
    },
    end: () => {
      setIsDragging(false);
    },
    collect: (monitor) => ({
      opacity: monitor.isDragging() ? 0.5 : 1,
    }),
  });

  // Drop functionality (for dropping onto this email to group/batch)
  const [{ isOver }, drop] = useDrop({
    accept: 'EMAIL',
    drop: (item: DragItem) => {
      // Handle drop logic if needed (e.g., for grouping emails)
      console.log('Dropped emails:', item.emailIds, 'onto email:', email.id);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    onSelect(email.id, e.target.checked);
  };

  const handleStarClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onStar(email.id);
  };

  const handleArchiveClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onArchive(email.id);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(email.id);
  };

  // Traditional drag and drop support for EmailFolders compatibility
  const handleDragStart = (e: React.DragEvent) => {
    const emailIds = isSelected ? [email.id] : [email.id]; // Include all selected emails if this one is selected
    e.dataTransfer.setData('application/json', JSON.stringify(emailIds));
    e.dataTransfer.effectAllowed = 'move';
  };

  const emailDate = new Date(email.date);
  const isToday = new Date().toDateString() === emailDate.toDateString();

  return (
    <div
      ref={(node) => drag(drop(node))}
      style={{ opacity }}
      draggable={true}
      onDragStart={handleDragStart}
      className={cn(
        'group flex items-center gap-3 px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800/80 hover:bg-blue-50/40 dark:hover:bg-slate-800/60 cursor-pointer transition-all duration-150',
        isSelected && 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800',
        isDragging && 'cursor-grabbing',
        isOver && 'bg-emerald-50 dark:bg-emerald-950/20',
        !email.read && 'bg-white dark:bg-slate-900/90',
        className
      )}
      onClick={() => onClick(email)}
    >
      {/* Selection Checkbox */}
      <div className="flex-shrink-0" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={handleCheckboxChange}
          onClick={(e) => e.stopPropagation()}
          className="h-4 w-4 rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
        />
      </div>

      {/* Star */}
      <div className="flex-shrink-0">
        <button
          onClick={handleStarClick}
          className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
          title={email.starred ? 'Remove star' : 'Star email'}
        >
          {email.starred ? (
            <Star className="h-4 w-4 text-yellow-500 fill-current" />
          ) : (
            <StarOff className="h-4 w-4 text-gray-400" />
          )}
        </button>
      </div>

      {/* Important Flag */}
      {email.important && (
        <div className="flex-shrink-0">
          <Flag className="h-4 w-4 text-yellow-600" />
        </div>
      )}

      {/* From */}
      <div className="flex-shrink-0 w-44 min-w-0 flex items-center gap-2">
        {!email.read && (
          <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" title="Unread" />
        )}
        <div className={cn(
          'truncate text-sm',
          !email.read ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'
        )}>
          {typeof email.from === 'string' ? email.from : (email.from?.name || email.from?.email || 'Unknown')}
        </div>
      </div>

      {/* Subject, Inline Smart Chips & Preview */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={cn(
            'text-sm truncate',
            !email.read ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'
          )}>
            {email.subject}
          </span>
          
          {/* Attachments indicator */}
          {email.attachments && email.attachments.length > 0 && (
            <Paperclip className="h-3 w-3 text-slate-400 flex-shrink-0" />
          )}

          {/* Inline Deadline / Docket Chip */}
          {intelligence?.detectedDateLabel && intelligence.detectedDateIso && onQuickDocket && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickDocket(email, intelligence.detectedDateIso!, intelligence.detectedDateLabel!);
              }}
              title="Add detected date to Sovereign Calendar"
              className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer"
            >
              <Calendar className="h-2.5 w-2.5" />
              {intelligence.detectedDateLabel} · + Add
            </button>
          )}

          {/* Inline Suggested Folder Chip */}
          {intelligence?.suggestedFolder && onQuickMove && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickMove(email, intelligence.suggestedFolder!);
              }}
              title={`Move email into folder "${intelligence.suggestedFolder}"`}
              className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
            >
              <FolderInput className="h-2.5 w-2.5" />
              → {intelligence.suggestedFolder}
            </button>
          )}
        </div>
        
        {/* Preview text */}
        {(email.snippet || email.preview) && (
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {email.snippet || email.preview}
          </div>
        )}
      </div>

      {/* Tags (filter out noisy raw UNREAD label since we show a sleek blue dot) */}
      {showTags && email.labels && email.labels.length > 0 && (
        <div className="flex-shrink-0 flex gap-1 max-w-28">
          {email.labels
            .filter((l) => (typeof l === 'string' ? l : l.name).toUpperCase() !== 'UNREAD')
            .slice(0, 2)
            .map((label, index) => (
              <Badge
                key={typeof label === 'string' ? label : label.id || index}
                variant="secondary"
                className="text-[10px] px-1.5 py-0.5 truncate bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
              >
                {typeof label === 'string' ? label : label.name}
              </Badge>
            ))}
        </div>
      )}

      {/* Quick Actions on Hover (Draft Reply, Send to HQ, Archive, Delete) */}
      <div className="flex-shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {onDraftReply && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDraftReply(email);
            }}
            className="p-1.5 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-md transition-colors cursor-pointer"
            title="Draft reply"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
        )}
        {onSendToHQ && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSendToHQ(email);
            }}
            className="p-1.5 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-md transition-colors cursor-pointer"
            title="Send to Agent HQ"
          >
            <Zap className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          onClick={handleArchiveClick}
          className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 rounded-md transition-colors cursor-pointer"
          title="Archive"
        >
          <Archive className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={handleDeleteClick}
          className="p-1.5 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-slate-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer"
          title="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Date */}
      <div className="flex-shrink-0 text-xs text-slate-500 dark:text-slate-400 w-16 text-right tabular-nums">
        {isToday 
          ? emailDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : formatDistanceToNow(emailDate, { addSuffix: true })
        }
      </div>
    </div>
  );
}
