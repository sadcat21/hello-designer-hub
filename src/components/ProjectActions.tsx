import { Database, GitBranch, Unplug, Edit3, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { Input } from './ui/input';
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Label } from './ui/label';

interface ProjectActionsProps {
  authToken: string | null;
  onActionComplete?: () => void;
}

export const ProjectActions = ({ authToken, onActionComplete }: ProjectActionsProps) => {
  const { toast } = useToast();
  const [newProjectName, setNewProjectName] = useState('');
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState<string>('');
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [isLoadingWorkspaces, setIsLoadingWorkspaces] = useState(false);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);

  // Load workspaces on mount
  useEffect(() => {
    if (authToken) {
      loadWorkspaces();
    }
  }, [authToken]);

  // Load projects when workspace changes
  useEffect(() => {
    if (selectedWorkspace && authToken) {
      loadProjects(selectedWorkspace);
    }
  }, [selectedWorkspace, authToken]);

  const loadWorkspaces = async () => {
    if (!authToken) return;

    setIsLoadingWorkspaces(true);
    try {
      const { data, error } = await supabase.functions.invoke('lovable-proxy', {
        body: { endpoint: 'workspaces' },
        headers: { Authorization: `Bearer ${authToken}` },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const workspaceList = data?.workspaces || data || [];
      setWorkspaces(workspaceList);
      
      // Auto-select first workspace
      if (workspaceList.length > 0) {
        setSelectedWorkspace(workspaceList[0].id);
      }
    } catch (error) {
      console.error('Load workspaces error:', error);
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'فشل تحميل الـ workspaces',
      });
    } finally {
      setIsLoadingWorkspaces(false);
    }
  };

  const loadProjects = async (workspaceId: string) => {
    if (!authToken) return;

    setIsLoadingProjects(true);
    try {
      const { data, error } = await supabase.functions.invoke('lovable-proxy', {
        body: { 
          endpoint: 'workspace-projects',
          body: { workspaceId }
        },
        headers: { Authorization: `Bearer ${authToken}` },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const projectList = data?.projects || data || [];
      setProjects(projectList);
      
      // Auto-select first project
      if (projectList.length > 0) {
        setSelectedProject(projectList[0].id);
      }
    } catch (error) {
      console.error('Load projects error:', error);
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'فشل تحميل المشاريع',
      });
    } finally {
      setIsLoadingProjects(false);
    }
  };

  const handleConnectSupabase = async () => {
    if (!authToken) {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'يرجى تسجيل الدخول أولاً',
      });
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('lovable-proxy', {
        body: {
          endpoint: 'connect-supabase',
          body: {
            projectId: selectedProject,
            messageId: `umsg_${Date.now()}`,
            aiMessageId: `aimsg_${Date.now()}`,
            orgId: 'jakvqejdgoazojfvhhqx',
            message: 'Please connect my supabase project `Sproduct`'
          }
        },
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (error) throw error;

      // Check for API errors in the response
      if (data?.error) {
        throw new Error(data.error);
      }

      toast({
        title: 'نجح الربط',
        description: 'تم ربط مشروع Supabase بنجاح',
      });
      onActionComplete?.();
    } catch (error) {
      console.error('Connect Supabase error:', error);
      toast({
        variant: 'destructive',
        title: 'فشل الربط',
        description: error instanceof Error ? error.message : 'حدث خطأ أثناء الربط',
      });
    }
  };

  const handleDisconnectSupabase = async () => {
    if (!authToken) {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'يرجى تسجيل الدخول أولاً',
      });
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('lovable-proxy', {
        body: {
          endpoint: 'disconnect-supabase',
          method: 'POST',
          body: { projectId: selectedProject }
        },
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (error) throw error;

      // Check for API errors in the response
      if (data?.error) {
        throw new Error(data.error);
      }

      toast({
        title: 'تم قطع الاتصال',
        description: 'تم قطع الاتصال بمشروع Supabase',
      });
      onActionComplete?.();
    } catch (error) {
      console.error('Disconnect Supabase error:', error);
      toast({
        variant: 'destructive',
        title: 'فشل قطع الاتصال',
        description: error instanceof Error ? error.message : 'حدث خطأ أثناء قطع الاتصال',
      });
    }
  };

  const handleGithubTransfer = async () => {
    if (!authToken) {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'يرجى تسجيل الدخول أولاً',
      });
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('lovable-proxy', {
        body: {
          endpoint: 'github-transfer',
          body: {
            projectId: selectedProject,
            transferData: {
              new_owner: {
                id: 208397858,
                name: 'sadcat21',
                type: 'User'
              }
            }
          }
        },
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (error) throw error;

      // Check for API errors in the response
      if (data?.error) {
        throw new Error(data.error);
      }

      toast({
        title: 'نجح النقل',
        description: 'تم نقل المشروع إلى GitHub بنجاح',
      });
      onActionComplete?.();
    } catch (error) {
      console.error('GitHub transfer error:', error);
      toast({
        variant: 'destructive',
        title: 'فشل النقل',
        description: error instanceof Error ? error.message : 'حدث خطأ أثناء النقل',
      });
    }
  };

  const handleRenameProject = async () => {
    if (!authToken) {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'يرجى تسجيل الدخول أولاً',
      });
      return;
    }

    if (!newProjectName.trim()) {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'يرجى إدخال اسم المشروع الجديد',
      });
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('lovable-proxy', {
        body: {
          endpoint: 'rename-project',
          body: {
            projectId: selectedProject,
            newName: newProjectName.trim()
          }
        },
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (error) throw error;

      // Check for API errors in the response
      if (data?.error) {
        throw new Error(data.error);
      }

      toast({
        title: 'نجح التعديل',
        description: 'تم تعديل اسم المشروع بنجاح',
      });
      setNewProjectName('');
      onActionComplete?.();
    } catch (error) {
      console.error('Rename project error:', error);
      toast({
        variant: 'destructive',
        title: 'فشل التعديل',
        description: error instanceof Error ? error.message : 'حدث خطأ أثناء تعديل الاسم',
      });
    }
  };

  return (
    <TooltipProvider>
      <div className="space-y-4">
        {/* Workspace and Project Selection */}
        <div className="p-4 bg-card rounded-lg border border-border space-y-3">
          <div className="space-y-2">
            <Label className="text-right block">Workspace</Label>
            <div className="flex gap-2">
              <Select value={selectedWorkspace} onValueChange={setSelectedWorkspace}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="اختر workspace" />
                </SelectTrigger>
                <SelectContent>
                  {workspaces.map((ws) => (
                    <SelectItem key={ws.id} value={ws.id}>
                      {ws.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={loadWorkspaces}
                    disabled={isLoadingWorkspaces}
                  >
                    <RefreshCw className={`h-4 w-4 ${isLoadingWorkspaces ? 'animate-spin' : ''}`} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>تحديث</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-right block">المشروع</Label>
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger>
                <SelectValue placeholder="اختر المشروع" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((proj) => (
                  <SelectItem key={proj.id} value={proj.id}>
                    {proj.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Project Name Input */}
        <div className="flex gap-2 items-center p-4 bg-card rounded-lg border border-border">
          <Input
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            placeholder="اسم المشروع الجديد"
            className="flex-1 text-right"
            dir="rtl"
            disabled={!selectedProject}
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                onClick={handleRenameProject}
                className="hover:bg-primary/10 hover:text-primary"
                disabled={!selectedProject}
              >
                <Edit3 className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>تعديل اسم المشروع</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 items-center justify-center p-4 bg-card rounded-lg border border-border">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                onClick={handleConnectSupabase}
                className="hover:bg-primary/10 hover:text-primary"
                disabled={!selectedProject}
              >
                <Database className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>ربط Supabase</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                onClick={handleDisconnectSupabase}
                className="hover:bg-destructive/10 hover:text-destructive"
                disabled={!selectedProject}
              >
                <Unplug className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>قطع الاتصال بـ Supabase</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                onClick={handleGithubTransfer}
                className="hover:bg-accent hover:text-accent-foreground"
                disabled={!selectedProject}
              >
                <GitBranch className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>نقل إلى GitHub</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </TooltipProvider>
  );
};