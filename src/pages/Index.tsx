import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Copy, LogOut } from 'lucide-react';
import { Task, AuthTokens } from '@/types/lovable';
import { LogEntry } from '@/components/LogsPanel';
import { TaskBar } from '@/components/TaskBar';
import { LoginPanel } from '@/components/LoginPanel';
import { ProjectSelector } from '@/components/ProjectSelector';
import { PromptEditor } from '@/components/PromptEditor';
import { ResponsePanel } from '@/components/ResponsePanel';
import { LogsPanel } from '@/components/LogsPanel';
import { ProjectActions } from '@/components/ProjectActions';
import { signInWithPassword, refreshIdToken } from '@/services/firebase';
import { getWorkspaces, getWorkspaceProjects, remixProject, sendChatMessage, getAIResponse, getCostCredits } from '@/services/lovable';
import { useToast } from '@/hooks/use-toast';

const FIXED_MESSAGE_ID = 'umsg_01k6ehd98he489n2v6vsvmbkjc';
const FIXED_AI_MESSAGE_ID = 'aimsg_01k6ehd99ae489n2vdw8gv4r8v';

const Index = () => {
  const { toast } = useToast();
  const [authTokens, setAuthTokens] = useState<AuthTokens | null>(null);
  const [tokenExpiresAt, setTokenExpiresAt] = useState<number | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [currentProject, setCurrentProject] = useState<any>(null);
  const [response, setResponse] = useState<string | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [isLoadingResponse, setIsLoadingResponse] = useState(false);
  const [isLoadingCredits, setIsLoadingCredits] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  const [tasks, setTasks] = useState<Task[]>([
    { id: 'signin', label: '1. Sign In → idToken', status: 'pending' },
    { id: 'refresh', label: '2. Refresh Token', status: 'pending' },
    { id: 'workspace', label: '3. Get Workspace', status: 'pending' },
    { id: 'remix', label: '4. Remix Project (Optional)', status: 'pending' },
    { id: 'chat', label: '5. Send Chat Message', status: 'pending' },
    { id: 'firestore', label: '6. Get AI Response', status: 'pending' },
  ]);

  const addLog = useCallback((type: LogEntry['type'], message: string) => {
    setLogs((prev) => [
      { id: Date.now().toString(), type, message, timestamp: new Date() },
      ...prev,
    ].slice(0, 50));
  }, []);

  const updateTask = useCallback((taskId: string, status: Task['status'], errorMessage?: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, status, errorMessage } : task
      )
    );
  }, []);

  const handleLogin = async (email: string, password: string) => {
    updateTask('signin', 'loading');
    try {
      const tokens = await signInWithPassword(email, password);
      setAuthTokens(tokens);
      
      // Calculate expiration time (expiresIn is in seconds)
      const expiresInMs = parseInt(tokens.expiresIn) * 1000;
      const expiresAt = Date.now() + expiresInMs;
      setTokenExpiresAt(expiresAt);
      
      updateTask('signin', 'success');
      addLog('success', 'Successfully signed in');
      
      // Auto-refresh token after 3 seconds
      setTimeout(async () => {
        await handleRefreshToken(tokens);
      }, 3000);
      
    } catch (error) {
      updateTask('signin', 'error', error instanceof Error ? error.message : 'Login failed');
      addLog('error', `Login failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  };

  const ensureValidToken = async (): Promise<string | null> => {
    if (!authTokens) {
      toast({
        variant: 'destructive',
        title: 'Not Authenticated',
        description: 'Please login first',
      });
      return null;
    }

    // Check if token is expired or will expire in next 5 minutes
    const bufferTime = 5 * 60 * 1000; // 5 minutes
    const now = Date.now();
    
    if (!tokenExpiresAt || now >= (tokenExpiresAt - bufferTime)) {
      addLog('info', 'Token expired, refreshing...');
      try {
        const newIdToken = await refreshIdToken(authTokens.refreshToken);
        const newTokens = { ...authTokens, idToken: newIdToken };
        setAuthTokens(newTokens);
        
        // Set new expiration time (tokens typically expire in 1 hour)
        const expiresAt = Date.now() + (60 * 60 * 1000);
        setTokenExpiresAt(expiresAt);
        
        addLog('success', 'Token refreshed successfully');
        return newIdToken;
      } catch (error) {
        addLog('error', 'Failed to refresh token');
        toast({
          variant: 'destructive',
          title: 'Token Refresh Failed',
          description: 'Please login again',
        });
        return null;
      }
    }

    return authTokens.idToken;
  };

  const handleGetWorkspace = async (idToken: string) => {
    updateTask('workspace', 'loading');
    try {
      // Prefer the provided token, fallback to ensuring a valid one from state
      const tokenToUse = idToken || (await ensureValidToken());
      if (!tokenToUse) return;
      
      const workspaces = await getWorkspaces(tokenToUse);
      console.log('Workspaces response:', workspaces);
      if (workspaces && workspaces.length > 0) {
        setWorkspaceId(workspaces[0].id);
        updateTask('workspace', 'success');
        addLog('success', `Workspace selected: ${workspaces[0].name || workspaces[0].id}`);
      } else {
        throw new Error('No workspaces found');
      }
    } catch (error) {
      console.error('Workspace fetch error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to get workspace';
      updateTask('workspace', 'error', errorMessage);
      addLog('error', `Workspace fetch failed: ${errorMessage}`);
      toast({
        variant: 'destructive',
        title: 'Workspace Error',
        description: errorMessage,
      });
    }
  };

  const handleRemix = async (projectId: string, wId: string) => {
    if (!authTokens) return;
    
    updateTask('remix', 'loading');
    try {
      const validToken = await ensureValidToken();
      if (!validToken) {
        updateTask('remix', 'error', 'Invalid token');
        return;
      }
      
      const project = await remixProject(validToken, projectId, wId);
      const newProjectId = project.project_id || project.id;
      if (newProjectId) {
        setCurrentProjectId(newProjectId);
        updateTask('remix', 'success');
        addLog('success', `Project remixed: ${newProjectId}`);
        toast({
          title: 'Project Remixed',
          description: `New project ID: ${newProjectId}`,
        });
        
        // تحديث الوركسبيس تلقائياً بعد نجاح الريميكس
        setTimeout(async () => {
          await handleGetWorkspace(validToken);
        }, 1000);
      } else {
        throw new Error('No project ID in response');
      }
    } catch (error) {
      updateTask('remix', 'error', error instanceof Error ? error.message : 'Remix failed');
      addLog('error', `Remix failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleSelectProject = (projectId: string, project?: any) => {
    setCurrentProjectId(projectId);
    if (project) {
      setCurrentProject(project);
    }
    addLog('info', `Selected project: ${projectId}`);
    toast({
      title: 'Project Selected',
      description: `Current project: ${projectId}`,
    });
  };

  const handleFetchProjects = async (wId: string) => {
    if (!authTokens) return [];
    
    try {
      const validToken = await ensureValidToken();
      if (!validToken) return [];
      
      const projects = await getWorkspaceProjects(validToken, wId);
      addLog('success', `Fetched ${projects.length} projects`);
      toast({
        title: 'Projects Loaded',
        description: `Found ${projects.length} project(s)`,
      });
      return projects;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      addLog('error', `Failed to fetch projects: ${errorMsg}`);
      toast({
        variant: 'destructive',
        title: 'Failed to Fetch Projects',
        description: errorMsg,
      });
      return [];
    }
  };

  const handleSendPrompt = async (prompt: string) => {
    if (!authTokens || !currentProjectId) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please login and select a project first',
      });
      return;
    }

    updateTask('chat', 'loading');
    setIsLoadingResponse(true);
    
    try {
      const validToken = await ensureValidToken();
      if (!validToken) {
        updateTask('chat', 'error', 'Invalid token');
        setIsLoadingResponse(false);
        return;
      }
      
      const message = {
        id: FIXED_MESSAGE_ID,
        message: prompt,
        ai_message_id: FIXED_AI_MESSAGE_ID,
        chat_only: false,
        current_page: '/',
        viewport_height: 1080,
        viewport_width: 1920,
      };

      await sendChatMessage(validToken, currentProjectId, message);
      updateTask('chat', 'success');
      addLog('success', 'Message sent successfully');
      
      // Start polling for response
      await pollForResponse();
      
      // Start credits timer
      setTimeout(() => fetchCredits(), 30000);
    } catch (error) {
      updateTask('chat', 'error', error instanceof Error ? error.message : 'Failed to send message');
      addLog('error', `Send failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setIsLoadingResponse(false);
    }
  };

  const pollForResponse = async () => {
    if (!authTokens || !currentProjectId) return;
    
    updateTask('firestore', 'loading');
    const maxAttempts = 60;
    let attempts = 0;

    const poll = async (): Promise<void> => {
      try {
        const validToken = await ensureValidToken();
        if (!validToken) {
          throw new Error('Invalid token');
        }
        
        const aiResponse = await getAIResponse(validToken, currentProjectId, FIXED_AI_MESSAGE_ID);
        
        if (aiResponse?.content) {
          setResponse(aiResponse.content);
          updateTask('firestore', 'success');
          addLog('success', 'AI response received');
          setIsLoadingResponse(false);
          return;
        }

        attempts++;
        if (attempts >= maxAttempts) {
          throw new Error('Response timeout after 10 minutes');
        }

        setTimeout(poll, 10000);
      } catch (error) {
        updateTask('firestore', 'error', error instanceof Error ? error.message : 'Failed to get response');
        addLog('error', `Response fetch failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        setIsLoadingResponse(false);
      }
    };

    await poll();
  };

  const fetchCredits = async () => {
    if (!authTokens || !currentProjectId) return;
    
    setIsLoadingCredits(true);
    try {
      const validToken = await ensureValidToken();
      if (!validToken) {
        throw new Error('Invalid token');
      }
      
      const cost = await getCostCredits(validToken, currentProjectId, FIXED_AI_MESSAGE_ID);
      if (cost !== null) {
        setCredits(cost);
        addLog('info', `Credits used: ${cost.toFixed(2)}`);
      }
    } catch (error) {
      addLog('error', `Failed to fetch credits: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoadingCredits(false);
    }
  };

  const handleCopyToken = async () => {
    if (!authTokens?.idToken) return;
    
    try {
      await navigator.clipboard.writeText(authTokens.idToken);
      toast({
        title: 'Token Copied',
        description: 'Token copied to clipboard',
      });
      addLog('info', 'Token copied to clipboard');
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Copy Failed',
        description: 'Failed to copy token',
      });
    }
  };

  const handleLogout = () => {
    setAuthTokens(null);
    setTokenExpiresAt(null);
    setWorkspaceId(null);
    setCurrentProjectId(null);
    setCurrentProject(null);
    setResponse(null);
    setCredits(null);
    setTasks([
      { id: 'signin', label: '1. Sign In → idToken', status: 'pending' },
      { id: 'refresh', label: '2. Refresh Token', status: 'pending' },
      { id: 'workspace', label: '3. Get Workspace', status: 'pending' },
      { id: 'remix', label: '4. Remix Project (Optional)', status: 'pending' },
      { id: 'chat', label: '5. Send Chat Message', status: 'pending' },
      { id: 'firestore', label: '6. Get AI Response', status: 'pending' },
    ]);
    addLog('info', 'Logged out successfully');
    toast({
      title: 'تم تسجيل الخروج',
      description: 'تم تسجيل الخروج بنجاح',
    });
  };

  const handleRefreshToken = async (tokens?: AuthTokens) => {
    const currentTokens = tokens || authTokens;
    if (!currentTokens) return;
    
    updateTask('refresh', 'loading');
    try {
      const newToken = await refreshIdToken(currentTokens.refreshToken);
      const updatedTokens = { ...currentTokens, idToken: newToken };
      setAuthTokens(updatedTokens);
      updateTask('refresh', 'success');
      addLog('success', `Token refreshed: ${newToken.slice(0, 12)}...${newToken.slice(-12)}`);
      toast({
        title: 'Token Refreshed',
        description: `New token: ${newToken.slice(0, 12)}...${newToken.slice(-12)}`,
      });
      
      // Auto-fetch workspace after 2 seconds
      setTimeout(async () => {
        await handleGetWorkspace(newToken);
      }, 2000);
      
    } catch (error) {
      updateTask('refresh', 'error', 'Refresh failed');
      addLog('error', 'Token refresh failed - please login again');
      toast({
        variant: 'destructive',
        title: 'Refresh Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  };

  // Auto-refresh token
  useEffect(() => {
    if (!authTokens) return;

    const interval = setInterval(async () => {
      updateTask('refresh', 'loading');
      try {
        const newToken = await refreshIdToken(authTokens.refreshToken);
        setAuthTokens({ ...authTokens, idToken: newToken });
        updateTask('refresh', 'success');
        addLog('info', `Token auto-refreshed: ${newToken.slice(0, 12)}...${newToken.slice(-12)}`);
      } catch (error) {
        updateTask('refresh', 'error', 'Auto-refresh failed');
        addLog('error', 'Token refresh failed - please login again');
      }
    }, 50 * 60 * 1000); // 50 minutes

    return () => clearInterval(interval);
  }, [authTokens, updateTask, addLog]);

  return (
    <div className="min-h-screen bg-background dark p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-primary bg-clip-text text-transparent mb-2">
            Lovable API Toolkit
          </h1>
          <p className="text-muted-foreground">
            Complete integration tool for Lovable project management
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <TaskBar tasks={tasks} />
            
            {!authTokens ? (
              <LoginPanel onLogin={handleLogin} isLoading={tasks[0].status === 'loading'} />
            ) : (
              <>
                <div className="space-y-2">
                  <div className="flex gap-4 items-center">
                    <div className="flex-1">
                      <p className="text-sm text-muted-foreground">
                        Token: {authTokens.idToken ? `${authTokens.idToken.slice(0, 12)}...${authTokens.idToken.slice(-12)}` : ''}
                      </p>
                    </div>
                    <Button
                      onClick={handleCopyToken}
                      variant="ghost"
                      size="icon"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      onClick={() => handleRefreshToken()}
                      variant="outline"
                      disabled={tasks[1].status === 'loading'}
                    >
                      {tasks[1].status === 'loading' ? 'Refreshing...' : 'Refresh Token'}
                    </Button>
                    <Button
                      onClick={handleLogout}
                      variant="destructive"
                      size="icon"
                      title="تسجيل الخروج"
                    >
                      <LogOut className="h-4 w-4" />
                    </Button>
                  </div>
                  {currentProjectId && (
                    <div className="p-4 bg-primary/10 rounded-lg border border-primary/20 space-y-3">
                      <div className="flex items-center gap-4">
                        {currentProject?.latest_screenshot_url && (
                          <img
                            src={currentProject.latest_screenshot_url}
                            alt={currentProject.name || 'Current Project'}
                            className="w-20 h-20 object-cover rounded-md border-2 border-primary/30"
                          />
                        )}
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground mb-1">Current Project</p>
                          {currentProject?.name && (
                            <p className="text-sm font-semibold text-foreground mb-1">
                              {currentProject.name}
                            </p>
                          )}
                          <p className="text-xs font-mono text-primary">
                            {currentProjectId}
                          </p>
                        </div>
                      </div>
                      <ProjectActions 
                        authToken={authTokens?.idToken || null}
                        onActionComplete={() => addLog('info', 'Action completed')}
                      />
                    </div>
                  )}
                </div>
                <ProjectSelector
                  onRemix={handleRemix}
                  onSelectProject={handleSelectProject}
                  onFetchProjects={handleFetchProjects}
                  workspaceId={workspaceId}
                  isLoading={tasks[3].status === 'loading'}
                  currentProjectId={currentProjectId}
                />
                <PromptEditor
                  onSend={handleSendPrompt}
                  isLoading={tasks[4].status === 'loading'}
                  disabled={!currentProjectId}
                />
                <ResponsePanel
                  response={response}
                  credits={credits}
                  isLoadingResponse={isLoadingResponse}
                  isLoadingCredits={isLoadingCredits}
                  onRefreshCredits={fetchCredits}
                />
              </>
            )}
          </div>

          <div className="space-y-6">
            <LogsPanel logs={logs} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
