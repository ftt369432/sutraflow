import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { userScopedJsonStorage } from '../lib/userScopedStorage';

export type ReviewItemSource = 'workbench' | 'hq' | 'routine' | 'subagent';
export type ReviewItemStatus = 'running' | 'ready_for_review' | 'approved' | 'needs_changes' | 'cancelled';

export interface ReviewQueueItem {
  id: string;
  title: string;
  workspace: string;
  source: ReviewItemSource;
  status: ReviewItemStatus;
  summary?: string;
  content?: string;
  filePath?: string;
  sessionId?: string;
  route: string;
  createdAt: number;
  updatedAt: number;
  approvedAt?: number;
}

interface ReviewQueueState {
  items: ReviewQueueItem[];
  startRun: (item: {
    id?: string;
    title: string;
    workspace: string;
    source: ReviewItemSource;
    sessionId?: string;
    route?: string;
    summary?: string;
  }) => string;
  completeRun: (
    id: string,
    payload: {
      title?: string;
      summary?: string;
      content?: string;
      filePath?: string;
      status?: ReviewItemStatus;
    }
  ) => void;
  cancelRun: (id: string, reason?: string) => void;
  approveItem: (id: string) => void;
  markNeedsChanges: (id: string) => void;
  removeItem: (id: string) => void;
  clearApproved: () => void;
}

export const useReviewQueueStore = create<ReviewQueueState>()(
  persist(
    (set) => ({
      items: [],

      startRun: (item) => {
        const id = item.id || `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const now = Date.now();
        const entry: ReviewQueueItem = {
          id,
          title: (item.title || 'Untitled Task').slice(0, 120),
          workspace: item.workspace || 'Workspace',
          source: item.source,
          status: 'running',
          summary: item.summary || 'In progress…',
          sessionId: item.sessionId,
          route: item.route || (item.source === 'workbench' ? '/workbench' : '/hq'),
          createdAt: now,
          updatedAt: now
        };
        set((state) => ({
          items: [entry, ...state.items.filter((i) => i.id !== id)].slice(0, 60)
        }));
        return id;
      },

      completeRun: (id, payload) => {
        const now = Date.now();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  title: payload.title ? payload.title.slice(0, 120) : item.title,
                  summary: payload.summary ?? item.summary,
                  content: payload.content ?? item.content,
                  filePath: payload.filePath ?? item.filePath,
                  status: payload.status || 'ready_for_review',
                  updatedAt: now
                }
              : item
          )
        }));
      },

      cancelRun: (id, reason) => {
        const now = Date.now();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'cancelled',
                  summary: reason || 'Stopped by user',
                  updatedAt: now
                }
              : item
          )
        }));
      },

      approveItem: (id) => {
        const now = Date.now();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id
              ? { ...item, status: 'approved', approvedAt: now, updatedAt: now }
              : item
          )
        }));
      },

      markNeedsChanges: (id) => {
        const now = Date.now();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id
              ? { ...item, status: 'needs_changes', updatedAt: now }
              : item
          )
        }));
      },

      removeItem: (id) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== id)
        }));
      },

      clearApproved: () => {
        set((state) => ({
          items: state.items.filter((item) => item.status !== 'approved' && item.status !== 'cancelled')
        }));
      }
    }),
    {
      name: 'sutraflow-review-queue-v1',
      storage: userScopedJsonStorage
    }
  )
);
