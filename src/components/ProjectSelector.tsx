import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { Copy, RefreshCw, FolderOpen, ExternalLink } from 'lucide-react';
import { Project } from '@/types/lovable';
import { ScrollArea } from './ui/scroll-area';

interface ProjectSelectorProps {
  onRemix: (projectId: string, workspaceId: string) => Promise<void>;
  onSelectProject: (projectId: string, project?: Project) => void;
  onFetchProjects: (workspaceId: string) => Promise<Project[]>;
  workspaceId: string | null;
  isLoading: boolean;
  currentProjectId: string | null;
}

export const ProjectSelector = ({ 
  onRemix, 
  onSelectProject, 
  onFetchProjects, 
  workspaceId, 
  isLoading,
  currentProjectId 
}: ProjectSelectorProps) => {
  const [projectId, setProjectId] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);

  // Update projectId when currentProjectId changes
  useEffect(() => {
    if (currentProjectId) {
      setProjectId(currentProjectId);
    }
  }, [currentProjectId]);

  const handleRemix = async () => {
    if (!projectId || !workspaceId) return;
    await onRemix(projectId, workspaceId);
  };

  const handleFetchProjects = async () => {
    if (!workspaceId) return;
    setIsLoadingProjects(true);
    try {
      const fetchedProjects = await onFetchProjects(workspaceId);
      setProjects(fetchedProjects);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      setIsLoadingProjects(false);
    }
  };

  const handleSelectProject = (id: string, project?: Project) => {
    onSelectProject(id, project);
  };

  useEffect(() => {
    if (workspaceId) {
      handleFetchProjects();
    }
  }, [workspaceId]);

  const getPreviewUrl = (projectName: string | undefined) => {
    if (!projectName) return null;
    return `https://preview--${projectName}.lovable.app/`;
  };

  return (
    <Card className="p-6 shadow-medium">
      <h3 className="text-lg font-semibold mb-4 text-foreground">Project Settings</h3>
      <div className="space-y-4">
        {/* Current Project ID Display */}
        {currentProjectId && (
          <div className="space-y-2">
            <Label htmlFor="currentProjectId">Current Project ID</Label>
            <Input
              id="currentProjectId"
              value={currentProjectId}
              readOnly
              className="bg-muted"
            />
          </div>
        )}

        {/* Remix Project Section */}
        <div className="space-y-2">
          <Label htmlFor="projectId">Remix Project (Optional)</Label>
          <div className="flex gap-2">
            <Input
              id="projectId"
              placeholder="Enter project ID to remix..."
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              disabled={isLoading}
            />
            <Button
              onClick={handleRemix}
              disabled={!projectId || !workspaceId || isLoading}
              variant="secondary"
              size="icon"
              title="Remix Project"
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Workspace Projects */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Workspace Projects</Label>
            <Button
              onClick={handleFetchProjects}
              disabled={!workspaceId || isLoadingProjects}
              variant="ghost"
              size="sm"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingProjects ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          
          {projects.length > 0 ? (
            <ScrollArea className="h-[400px] rounded-md border p-2">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {projects.map((project) => {
                  const previewUrl = getPreviewUrl(project.name);
                  return (
                    <button
                      key={project.id || project.project_id}
                      onClick={() => handleSelectProject(project.id || project.project_id || '', project)}
                      className={`relative group rounded-lg overflow-hidden border-2 transition-all ${
                        (project.id || project.project_id) === currentProjectId
                          ? 'border-primary shadow-lg'
                          : 'border-transparent hover:border-accent'
                      }`}
                    >
                      {project.latest_screenshot_url ? (
                        <img
                          src={project.latest_screenshot_url}
                          alt={project.name || 'Project'}
                          className="w-full h-24 object-cover"
                        />
                      ) : (
                        <div className="w-full h-24 bg-muted flex items-center justify-center">
                          <FolderOpen className="w-6 h-6 text-muted-foreground" />
                        </div>
                      )}
                      
                      {/* Floating Action Buttons */}
                      <div className="absolute top-2 left-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                        {/* Preview Icon Button */}
                        {previewUrl && (
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(previewUrl, '_blank');
                            }}
                            className="bg-black/60 hover:bg-black/80 text-white p-1.5 rounded-full transition-all cursor-pointer"
                            title="Open Preview"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </div>
                        )}
                        
                        {/* Remix Icon Button */}
                        <div
                          onClick={async (e) => {
                            e.stopPropagation();
                            const projectIdToRemix = project.id || project.project_id;
                            if (projectIdToRemix && workspaceId) {
                              await onRemix(projectIdToRemix, workspaceId);
                            }
                          }}
                          className="bg-black/60 hover:bg-black/80 text-white p-1.5 rounded-full transition-all cursor-pointer"
                          title="Remix Project"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      
                      {/* Project Name */}
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                        <p className="text-xs text-white font-medium truncate">
                          {project.name || project.id || project.project_id}
                        </p>
                      </div>
                      
                      {/* Active Badge */}
                      {(project.id || project.project_id) === currentProjectId && (
                        <div className="absolute top-2 right-2 bg-primary text-primary-foreground px-2 py-1 rounded-full text-xs font-semibold">
                          Active
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <FolderOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No projects found</p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
