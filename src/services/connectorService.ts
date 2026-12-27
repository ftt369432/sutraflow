import { googleTokenManager } from './GoogleTokenManager';

export type ConnectorCategory = 'storage' | 'workspace' | 'comms' | 'dev';

export type ConnectorIconName =
  | 'Mail'
  | 'Calendar'
  | 'Cloud'
  | 'MessageSquare'
  | 'Code'
  | 'Database'
  | 'HardDrive'
  | 'FolderSync'
  | 'Layers'
  | 'Video'
  | 'Zap';

export interface ConnectorInfo {
  id: string;
  name: string;
  description: string;
  category: ConnectorCategory;
  status: 'connected' | 'disconnected';
  iconName: ConnectorIconName;
  authMode: 'google_oauth' | 'token';
  tokenLabel?: string;
  tokenPlaceholder?: string;
  docsUrl?: string;
  localFolderHint?: string;
}

type Listener = (connectors: ConnectorInfo[]) => void;

const TOKEN_STORAGE_PREFIX = 'sutraflow_connector_token_';

const PLUGIN_CATALOG: Array<Omit<ConnectorInfo, 'status'>> = [
  {
    id: 'drive',
    name: 'Google Drive',
    description: 'Index documents, PDFs, and shared folders via Google OAuth or local G:\\My Drive.',
    category: 'storage',
    iconName: 'Cloud',
    authMode: 'google_oauth',
    docsUrl: 'https://drive.google.com',
    localFolderHint: 'Google Drive',
  },
  {
    id: 'onedrive',
    name: 'Microsoft 365 / OneDrive',
    description: 'Connect OneDrive, SharePoint & Outlook via Graph token or mount local OneDrive folder.',
    category: 'storage',
    iconName: 'HardDrive',
    authMode: 'token',
    tokenLabel: 'Microsoft Graph Access Token',
    tokenPlaceholder: 'eyJ0eXAiOiJKV1QiLCJ...',
    docsUrl: 'https://portal.azure.com',
    localFolderHint: 'OneDrive',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    description: 'Sync Dropbox folders into SutraDrive for local RAG search & Agent HQ access.',
    category: 'storage',
    iconName: 'FolderSync',
    authMode: 'token',
    tokenLabel: 'Dropbox App Access Token',
    tokenPlaceholder: 'sl.u.AF...',
    docsUrl: 'https://www.dropbox.com/developers/apps',
    localFolderHint: 'Dropbox',
  },
  {
    id: 'box',
    name: 'Box',
    description: 'Enterprise document vault connector for legal, finance, and regulated teams.',
    category: 'storage',
    iconName: 'Layers',
    authMode: 'token',
    tokenLabel: 'Box Developer / OAuth Token',
    tokenPlaceholder: 'box_dev_token...',
    docsUrl: 'https://app.box.com/developers/console',
  },
  {
    id: 'notion',
    name: 'Notion',
    description: 'Query databases, push SOPs & sync meeting notes straight into your Knowledge Base.',
    category: 'workspace',
    iconName: 'Database',
    authMode: 'token',
    tokenLabel: 'Notion Internal Integration Token',
    tokenPlaceholder: 'ntn_... or secret_...',
    docsUrl: 'https://www.notion.so/my-integrations',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    description: 'Read, triage, draft replies, and index emails.',
    category: 'workspace',
    iconName: 'Mail',
    authMode: 'google_oauth',
  },
  {
    id: 'calendar',
    name: 'Google Calendar',
    description: 'Schedule events, deadlines & track availability.',
    category: 'workspace',
    iconName: 'Calendar',
    authMode: 'google_oauth',
  },
  {
    id: 'zoom',
    name: 'Zoom',
    description: 'Pull cloud recording transcripts into Agent HQ summaries and action items.',
    category: 'workspace',
    iconName: 'Video',
    authMode: 'token',
    tokenLabel: 'Zoom Server-to-Server OAuth Token',
    tokenPlaceholder: 'eyJhbGciOiJIUzI1NiJ9...',
    docsUrl: 'https://marketplace.zoom.us',
  },
  {
    id: 'slack',
    name: 'Slack Workspace',
    description: 'Send morning briefs, case alerts, and autonomous routine reports.',
    category: 'comms',
    iconName: 'MessageSquare',
    authMode: 'token',
    tokenLabel: 'Slack Bot Token or Webhook URL',
    tokenPlaceholder: 'xoxb-... or https://hooks.slack.com/...',
    docsUrl: 'https://api.slack.com/apps',
  },
  {
    id: 'discord',
    name: 'Discord',
    description: 'Stream live notifications, renders, and alerts to a private channel.',
    category: 'comms',
    iconName: 'MessageSquare',
    authMode: 'token',
    tokenLabel: 'Discord Webhook URL',
    tokenPlaceholder: 'https://discord.com/api/webhooks/...',
    docsUrl: 'https://discord.com/developers/docs/resources/webhook',
  },
  {
    id: 'github',
    name: 'GitHub',
    description: 'Audit repos, inspect PRs, and track release commits from Agent HQ.',
    category: 'dev',
    iconName: 'Code',
    authMode: 'token',
    tokenLabel: 'GitHub Personal Access Token',
    tokenPlaceholder: 'github_pat_... or ghp_...',
    docsUrl: 'https://github.com/settings/tokens',
  },
  {
    id: 'linear',
    name: 'Linear',
    description: 'Sync roadmap issues and push agent-generated engineering tasks.',
    category: 'dev',
    iconName: 'Layers',
    authMode: 'token',
    tokenLabel: 'Linear API Key',
    tokenPlaceholder: 'lin_api_...',
    docsUrl: 'https://linear.app/settings/api',
  },
  {
    id: 'zapier',
    name: 'Zapier / Make',
    description: 'Trigger 6,000+ external apps using a signed outbound webhook URL.',
    category: 'dev',
    iconName: 'Zap',
    authMode: 'token',
    tokenLabel: 'Zapier / Make Catch Webhook URL',
    tokenPlaceholder: 'https://hooks.zapier.com/hooks/catch/...',
    docsUrl: 'https://zapier.com/apps/webhook',
  },
];

class ConnectorService {
  private static instance: ConnectorService;
  private listeners: Set<Listener> = new Set();
  private connectors: ConnectorInfo[] = [];

  private constructor() {
    this.updateStatus();
    setInterval(() => this.updateStatus(), 10000);
  }

  public static getInstance(): ConnectorService {
    if (!ConnectorService.instance) {
      ConnectorService.instance = new ConnectorService();
    }
    return ConnectorService.instance;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener([...this.connectors]);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const list = [...this.connectors];
    this.listeners.forEach(l => l(list));
  }

  public getToken(id: string): string | null {
    try {
      if (id === 'notion') {
        return (
          localStorage.getItem(`${TOKEN_STORAGE_PREFIX}notion`) ||
          localStorage.getItem('notion_api_key') ||
          null
        );
      }
      return localStorage.getItem(`${TOKEN_STORAGE_PREFIX}${id}`) || null;
    } catch {
      return null;
    }
  }

  public hasToken(id: string): boolean {
    const t = this.getToken(id);
    return Boolean(t && t.trim().length > 0);
  }

  public async saveToken(id: string, rawToken: string): Promise<boolean> {
    const trimmed = rawToken.trim();
    if (!trimmed) return false;
    try {
      localStorage.setItem(`${TOKEN_STORAGE_PREFIX}${id}`, trimmed);
      localStorage.setItem(`genieflow_connector_${id}_connected`, 'true');
      if (id === 'notion') {
        localStorage.setItem('notion_api_key', trimmed);
      }
      await this.updateStatus();
      return true;
    } catch (e) {
      console.error(`Failed to save token for ${id}`, e);
      return false;
    }
  }

  public async updateStatus(): Promise<ConnectorInfo[]> {
    const googleTokenInfo = googleTokenManager.getTokenInfo();
    const hasGoogleAuth = googleTokenInfo.hasToken && googleTokenInfo.isValid;

    this.connectors = PLUGIN_CATALOG.map((item) => {
      let connected = false;
      if (item.authMode === 'google_oauth') {
        if (item.id === 'drive') {
          connected = hasGoogleAuth && localStorage.getItem('genieflow_connector_drive_enabled') !== 'false';
        } else {
          connected = hasGoogleAuth;
        }
      } else {
        connected =
          this.hasToken(item.id) ||
          localStorage.getItem(`genieflow_connector_${item.id}_connected`) === 'true';
      }

      return {
        ...item,
        status: connected ? 'connected' : 'disconnected',
      };
    });

    this.notify();
    return this.connectors;
  }

  public async connect(id: string, token?: string): Promise<boolean> {
    try {
      if (id === 'gmail' || id === 'calendar') {
        await googleTokenManager.initiateReAuthentication();
        return true;
      }

      if (id === 'drive') {
        localStorage.setItem('genieflow_connector_drive_enabled', 'true');
        if (!googleTokenManager.getTokenInfo().hasToken) {
          await googleTokenManager.initiateReAuthentication();
        } else {
          await this.updateStatus();
        }
        return true;
      }

      if (token && token.trim()) {
        return this.saveToken(id, token);
      }

      return false;
    } catch (e) {
      console.error(`Failed to connect ${id}`, e);
      return false;
    }
  }

  public async disconnect(id: string): Promise<boolean> {
    try {
      if (id === 'gmail' || id === 'calendar') {
        googleTokenManager.clearToken();
        localStorage.setItem('genieflow_connector_drive_enabled', 'false');
        await this.updateStatus();
        return true;
      }

      if (id === 'drive') {
        localStorage.setItem('genieflow_connector_drive_enabled', 'false');
        await this.updateStatus();
        return true;
      }

      localStorage.removeItem(`${TOKEN_STORAGE_PREFIX}${id}`);
      localStorage.removeItem(`genieflow_connector_${id}_connected`);
      if (id === 'notion') {
        localStorage.removeItem('notion_api_key');
      }
      await this.updateStatus();
      return true;
    } catch (e) {
      console.error(`Failed to disconnect ${id}`, e);
      return false;
    }
  }
}

export const connectorService = ConnectorService.getInstance();
