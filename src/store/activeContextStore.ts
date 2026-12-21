import { create } from 'zustand';

export interface ActiveEmailAttachment {
  index: number;
  filename: string;
  contentType?: string;
  size?: number;
}

export interface ActiveEmailContext {
  id: string;
  accountId: string;
  subject: string;
  from: string;
  to?: string;
  date: string;
  snippet?: string;
  body?: string;
  attachments: ActiveEmailAttachment[];
}

export interface ActiveContextState {
  source: 'email' | 'drive' | 'task' | 'calendar' | 'none';
  summary: string;
  emails: ActiveEmailContext[];
  updatedAt: number;
  setEmailContext: (emails: ActiveEmailContext[]) => void;
  clearContext: () => void;
}

function buildEmailSummary(emails: ActiveEmailContext[]): string {
  if (!emails.length) return '';
  if (emails.length === 1) {
    const first = emails[0];
    const attCount = first.attachments?.length || 0;
    const attLabel = attCount > 0 ? ` (${attCount} file${attCount === 1 ? '' : 's'})` : '';
    const subj = (first.subject || '(No Subject)').trim();
    return `${subj.slice(0, 48)}${subj.length > 48 ? '…' : ''}${attLabel}`;
  }
  const totalAtt = emails.reduce((sum, e) => sum + (e.attachments?.length || 0), 0);
  const attLabel = totalAtt > 0 ? ` · ${totalAtt} file${totalAtt === 1 ? '' : 's'}` : '';
  return `${emails.length} emails selected${attLabel}`;
}

export const useActiveContextStore = create<ActiveContextState>((set) => ({
  source: 'none',
  summary: '',
  emails: [],
  updatedAt: 0,

  setEmailContext: (emails) => {
    if (!emails || emails.length === 0) {
      set({
        source: 'none',
        summary: '',
        emails: [],
        updatedAt: Date.now(),
      });
      return;
    }
    set({
      source: 'email',
      summary: buildEmailSummary(emails),
      emails,
      updatedAt: Date.now(),
    });
  },

  clearContext: () =>
    set({
      source: 'none',
      summary: '',
      emails: [],
      updatedAt: Date.now(),
    }),
}));
