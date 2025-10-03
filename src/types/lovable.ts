export interface AuthTokens {
  idToken: string;
  refreshToken: string;
  expiresIn: string;
  localId: string;
  email: string;
}

export interface Workspace {
  id: string;
  name: string;
}

export interface Project {
  id?: string;
  project_id?: string;
  name?: string;
  workspace_id?: string;
  latest_screenshot_url?: string;
}

export interface ChatMessage {
  id: string;
  message: string;
  ai_message_id: string;
  chat_only: boolean;
  current_page: string;
  viewport_height: number;
  viewport_width: number;
}

export interface AIResponse {
  content: string;
  cost_credits?: number;
}

export type TaskStatus = 'pending' | 'loading' | 'success' | 'error';

export interface Task {
  id: string;
  label: string;
  status: TaskStatus;
  errorMessage?: string;
}
