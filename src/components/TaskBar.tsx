import { Task } from '@/types/lovable';
import { Check, Loader2, X, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';

interface TaskBarProps {
  tasks: Task[];
  onRetry?: (taskId: string) => void;
}

export const TaskBar = ({ tasks, onRetry }: TaskBarProps) => {
  const getStatusIcon = (status: Task['status']) => {
    switch (status) {
      case 'loading':
        return <Loader2 className="w-5 h-5 animate-spin text-warning" />;
      case 'success':
        return <Check className="w-5 h-5 text-success" />;
      case 'error':
        return <X className="w-5 h-5 text-destructive" />;
      default:
        return <div className="w-5 h-5 rounded-full border-2 border-muted" />;
    }
  };

  return (
    <div className="w-full bg-card rounded-lg shadow-medium p-6 border border-border">
      <h2 className="text-lg font-semibold mb-4 text-foreground">Workflow Progress</h2>
      <div className="space-y-4">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex items-center gap-4 p-3 rounded-md bg-secondary/50 transition-all hover:bg-secondary"
          >
            <div className="flex-shrink-0">{getStatusIcon(task.status)}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground">{task.label}</p>
              {task.errorMessage && (
                <p className="text-xs text-destructive mt-1">{task.errorMessage}</p>
              )}
            </div>
            {task.status === 'error' && onRetry && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onRetry(task.id)}
                className="flex-shrink-0"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
