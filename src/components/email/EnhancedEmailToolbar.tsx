import React, { useState } from 'react';
import { 
  Archive, 
  Trash2, 
  FolderPlus, 
  CheckSquare, 
  Tag,
  Star,
  StarOff,
  MoreHorizontal,
  Calendar,
  Clock,
  Flag,
  Copy,
  Forward,
  Reply,
  Download,
  Folder
} from 'lucide-react';
import { Button } from '../ui/Button';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '../ui/DropdownMenu';
import { Badge } from '../ui/Badge';
import { EmailMessage, EmailFolder } from '../../services/email/types';

interface EnhancedEmailToolbarProps {
  selectedEmails: EmailMessage[];
  folders: EmailFolder[];
  onArchive: () => void;
  onDelete: () => void;
  onMove: (folderId: string) => void;
  onCreateTasks: () => void;
  onAddTags: (tags: string[]) => void;
  onRemoveTags: (tags: string[]) => void;
  onMarkAsRead: () => void;
  onMarkAsUnread: () => void;
  onStar: () => void;
  onUnstar: () => void;
  onMarkImportant: () => void;
  onMarkUnimportant: () => void;
  onCreateCalendarEvents: () => void;
  onSnooze: (duration: string) => void;
  onExport: () => void;
  availableTags?: string[];
}

export function EnhancedEmailToolbar({ 
  selectedEmails,
  folders,
  onArchive,
  onDelete,
  onMove,
  onCreateTasks,
  onAddTags,
  onRemoveTags,
  onMarkAsRead,
  onMarkAsUnread,
  onStar,
  onUnstar,
  onMarkImportant,
  onMarkUnimportant,
  onCreateCalendarEvents,
  onSnooze,
  onExport,
  availableTags = []
}: EnhancedEmailToolbarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  if (selectedEmails.length === 0) return null;

  const hasUnread = selectedEmails.some(email => !email.read);
  const hasRead = selectedEmails.some(email => email.read);
  const hasStarred = selectedEmails.some(email => email.starred);
  const hasUnstarred = selectedEmails.some(email => !email.starred);

  return (
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl shadow-slate-900/15 dark:shadow-black/50 border border-slate-200/90 dark:border-slate-700/80 px-3.5 py-2 flex items-center gap-1.5 z-50 max-w-[95%] whitespace-nowrap">
      <div className="flex items-center gap-2 pr-2.5 mr-1 border-r border-slate-200 dark:border-slate-700">
        <Badge variant="secondary" className="text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-200 border border-blue-200/70 dark:border-blue-500/30">
          {selectedEmails.length} selected
        </Badge>
      </div>

      {/* Primary Actions */}
      <div className="flex items-center gap-1">
        <Button
          onClick={onArchive}
          variant="ghost"
          size="sm"
          className="gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Archive emails"
        >
          <Archive className="h-4 w-4" />
          Archive
        </Button>

        <Button
          onClick={onDelete}
          variant="ghost"
          size="sm"
          className="gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 font-semibold"
          title="Delete emails"
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </Button>

        {/* Move to Folder */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
              <FolderPlus className="h-4 w-4" />
              Move
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="center" className="w-56 max-h-64 overflow-y-auto z-[9995]">
            {folders.map(folder => (
              <DropdownMenuItem
                key={folder.id}
                onClick={() => onMove(folder.id)}
                className="gap-2"
              >
                <Folder className="h-4 w-4" />
                {folder.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Quick Actions */}
        {hasUnstarred && (
          <Button
            onClick={onStar}
            variant="ghost"
            size="sm"
            className="gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Star emails"
          >
            <Star className="h-4 w-4" />
          </Button>
        )}
        
        {hasStarred && (
          <Button
            onClick={onUnstar}
            variant="ghost"
            size="sm"
            className="gap-1.5 text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Remove star"
          >
            <StarOff className="h-4 w-4" />
          </Button>
        )}

        <Button
          onClick={onCreateCalendarEvents}
          variant="ghost"
          size="sm"
          className="gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Create calendar events"
        >
          <Calendar className="h-4 w-4" />
          Calendar
        </Button>
      </div>

      {/* More Actions Menu */}
      <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <MoreHorizontal className="h-4 w-4" />
            More
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" className="w-56 z-[9995]">
          {/* Read/Unread Actions */}
          {hasUnread && (
            <DropdownMenuItem onClick={onMarkAsRead} className="gap-2">
              <CheckSquare className="h-4 w-4" />
              Mark as read
            </DropdownMenuItem>
          )}
          {hasRead && (
            <DropdownMenuItem onClick={onMarkAsUnread} className="gap-2">
              <CheckSquare className="h-4 w-4" />
              Mark as unread
            </DropdownMenuItem>
          )}
          
          <DropdownMenuSeparator />

          {/* Importance Actions */}
          <DropdownMenuItem onClick={onMarkImportant} className="gap-2">
            <Flag className="h-4 w-4" />
            Mark as important
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onMarkUnimportant} className="gap-2">
            <Flag className="h-4 w-4" />
            Mark as not important
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {/* Tagging */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="gap-2">
              <Tag className="h-4 w-4" />
              Add tags
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {availableTags.map(tag => (
                <DropdownMenuItem
                  key={tag}
                  onClick={() => onAddTags([tag])}
                  className="gap-2"
                >
                  <Tag className="h-3 w-3" />
                  {tag}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          {/* Snooze */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="gap-2">
              <Clock className="h-4 w-4" />
              Snooze
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={() => onSnooze('1hour')} className="gap-2">
                <Clock className="h-3 w-3" />
                1 hour
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSnooze('tomorrow')} className="gap-2">
                <Clock className="h-3 w-3" />
                Tomorrow 8 AM
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onSnooze('next-week')} className="gap-2">
                <Clock className="h-3 w-3" />
                Next week
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          <DropdownMenuSeparator />

          {/* Tasks and Calendar */}
          <DropdownMenuItem onClick={onCreateTasks} className="gap-2">
            <CheckSquare className="h-4 w-4" />
            Create tasks
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {/* Export */}
          <DropdownMenuItem onClick={onExport} className="gap-2">
            <Download className="h-4 w-4" />
            Export selected
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
