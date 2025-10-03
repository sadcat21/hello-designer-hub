import { Workspace, Project, ChatMessage, AIResponse } from '@/types/lovable';

const EDGE_FUNCTION_URL = 'https://jevzzasfjwrcekqghnic.supabase.co/functions/v1/lovable-proxy';

const proxyRequest = async (idToken: string, payload: any) => {
  try {
    console.log('Proxy request payload:', payload);
    
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    console.log('Proxy response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Proxy error response:', errorText);
      
      try {
        const errorData = JSON.parse(errorText);
        throw new Error(errorData.error || `Request failed with status ${response.status}`);
      } catch (e) {
        throw new Error(`Request failed with status ${response.status}: ${errorText}`);
      }
    }

    const data = await response.json();
    console.log('Proxy response data:', data);
    return data;
  } catch (error) {
    console.error('Proxy request error:', error);
    throw error;
  }
};

export const getWorkspaces = async (idToken: string): Promise<Workspace[]> => {
  try {
    console.log('Fetching workspaces via proxy...');
    const data = await proxyRequest(idToken, { endpoint: 'workspaces' });
    console.log('Workspace API response:', data);
    
    const workspaces = data.workspaces || data;
    return workspaces;
  } catch (error) {
    console.error('Workspace fetch error:', error);
    throw error;
  }
};

export const getWorkspaceProjects = async (
  idToken: string,
  workspaceId: string
): Promise<Project[]> => {
  try {
    console.log('Fetching workspace projects via proxy...');
    const data = await proxyRequest(idToken, {
      endpoint: 'workspace-projects',
      body: { workspaceId },
    });
    console.log('Projects API response:', data);
    
    return data.projects || data;
  } catch (error) {
    console.error('Projects fetch error:', error);
    throw error;
  }
};

export const remixProject = async (
  idToken: string,
  projectId: string,
  workspaceId: string
): Promise<Project> => {
  return proxyRequest(idToken, {
    endpoint: 'remix',
    method: 'POST',
    body: { projectId, workspaceId, include_history: false, include_custom_knowledge: false },
  });
};

export const sendChatMessage = async (
  idToken: string,
  projectId: string,
  message: ChatMessage
): Promise<void> => {
  await proxyRequest(idToken, {
    endpoint: 'chat',
    method: 'POST',
    body: { projectId, message },
  });
};

export const getAIResponse = async (
  idToken: string,
  projectId: string,
  aiMessageId: string
): Promise<AIResponse | null> => {
  const data = await proxyRequest(idToken, {
    endpoint: 'ai-response',
    body: { projectId, aiMessageId },
  });

  if (!data || !data.fields?.content?.stringValue) {
    return null;
  }

  return {
    content: data.fields.content.stringValue,
  };
};

export const getCostCredits = async (
  idToken: string,
  projectId: string,
  aiMessageId: string
): Promise<number | null> => {
  const data = await proxyRequest(idToken, {
    endpoint: 'cost-credits',
    body: { projectId, aiMessageId },
  });

  if (!data) {
    return null;
  }

  return data.fields?.cost_credits?.doubleValue || null;
};
