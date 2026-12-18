import type { IMAPConfig, EmailMessage, EmailFolder } from './types';

const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL || ''}/api/email`;

export class IMAPService {
  private config: IMAPConfig | null = null;
  private accountId: string | null = null;

  constructor(accountId?: string | null, config?: IMAPConfig | null) {
    if (accountId) this.accountId = accountId;
    if (config) this.config = config;
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.config) {
      // Safe unicode base64 encoding
      const jsonStr = JSON.stringify(this.config);
      const encoded = btoa(unescape(encodeURIComponent(jsonStr)));
      headers['x-imap-config'] = encoded;
    }
    return headers;
  }

  async connect(config: IMAPConfig): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/connect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(config),
    });

    if (!response.ok) {
      let errorMsg = 'Failed to connect to email server';
      try {
        const errorData = await response.json();
        if (errorData?.error) errorMsg = errorData.error;
      } catch (_) {}
      throw new Error(errorMsg);
    }

    const { accountId } = await response.json();
    this.config = config;
    this.accountId = accountId;
  }

  async disconnect(): Promise<void> {
    this.config = null;
    this.accountId = null;
  }

  async getFolders(): Promise<EmailFolder[]> {
    if (!this.accountId) {
      throw new Error('Not connected to email server');
    }

    const response = await fetch(`${API_BASE_URL}/${this.accountId}/folders`, {
      headers: this.getHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch folders');
    }

    const data = await response.json();
    return data.folders || [];
  }

  async getMessages(options: {
    folder?: string;
    query?: string;
    pageToken?: string;
    maxResults?: number;
  } = {}): Promise<{
    messages: EmailMessage[];
    nextPageToken?: string;
  }> {
    if (!this.accountId) {
      throw new Error('Not connected to email server');
    }

    const params = new URLSearchParams({
      folderId: options.folder || 'INBOX',
      limit: (options.maxResults || 100).toString(),
      ...(options.query && { query: options.query }),
      ...(options.pageToken && { pageToken: options.pageToken }),
    });

    const response = await fetch(`${API_BASE_URL}/${this.accountId}/messages?${params}`, {
      headers: this.getHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch messages');
    }

    return response.json();
  }

  async getMessage(messageId: string): Promise<EmailMessage | null> {
    if (!this.accountId) {
      throw new Error('Not connected to email server');
    }

    try {
      const response = await fetch(`${API_BASE_URL}/${this.accountId}/messages/${encodeURIComponent(messageId)}`, {
        headers: this.getHeaders()
      });
      if (!response.ok) {
        return null;
      }
      const data = await response.json();
      return data.message || data || null;
    } catch {
      return null;
    }
  }

  async getAttachmentBlob(
    messageId: string,
    attachmentIndex: number,
    folder = 'INBOX'
  ): Promise<{ blob: Blob; filename: string; contentType: string }> {
    if (!this.accountId) {
      throw new Error('Not connected to email server');
    }
    const params = new URLSearchParams({ folderId: folder });
    const response = await fetch(
      `${API_BASE_URL}/${this.accountId}/messages/${encodeURIComponent(messageId)}/attachments/${attachmentIndex}?${params}`,
      { headers: this.getHeaders() }
    );
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(errText || `Failed to download attachment (${response.status})`);
    }
    const blob = await response.blob();
    const headerName = response.headers.get('X-Attachment-Filename');
    const filename = headerName ? decodeURIComponent(headerName) : `attachment-${attachmentIndex + 1}`;
    const contentType = response.headers.get('Content-Type') || blob.type || 'application/octet-stream';
    return { blob, filename, contentType };
  }

  async sendMessage(message: {
    to: string[];
    cc?: string[];
    bcc?: string[];
    subject: string;
    body: string;
    attachments?: Array<{
      filename: string;
      content: any;
      contentType: string;
    }>;
  }): Promise<void> {
    if (!this.accountId || !this.config) {
      throw new Error('Not connected to email server');
    }

    const response = await fetch(`${API_BASE_URL}/${this.accountId}/send`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        ...message,
        from: this.config.email,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to send message');
    }
  }

  async markAsRead(messageId: string, isRead: boolean = true, folderId: string = 'INBOX'): Promise<void> {
    if (!this.accountId) {
      throw new Error('Not connected to email server');
    }
    const response = await fetch(`${API_BASE_URL}/${this.accountId}/messages/${encodeURIComponent(messageId)}/read`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ folderId, isRead }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update read status');
    }
  }

  async deleteMessage(messageId: string, folderId: string = 'INBOX'): Promise<void> {
    if (!this.accountId) {
      throw new Error('Not connected to email server');
    }
    const params = new URLSearchParams({ folderId });
    const response = await fetch(`${API_BASE_URL}/${this.accountId}/messages/${encodeURIComponent(messageId)}?${params}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete message');
    }
  }

  async moveMessage(messageId: string, targetFolder: string, folderId: string = 'INBOX'): Promise<void> {
    if (!this.accountId) {
      throw new Error('Not connected to email server');
    }
    const response = await fetch(`${API_BASE_URL}/${this.accountId}/messages/${encodeURIComponent(messageId)}/move`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ folderId, targetFolder }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to move message');
    }
  }

  async createFolder(folderName: string): Promise<{ created: boolean; folder: { id: string; name: string; path: string } }> {
    if (!this.accountId) {
      throw new Error('Not connected to email server');
    }
    const response = await fetch(`${API_BASE_URL}/${this.accountId}/folders`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ name: folderName }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to create folder');
    }
    return response.json();
  }
}