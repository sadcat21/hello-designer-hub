import { Card } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { AlertCircle, Info, CheckCircle } from 'lucide-react';

export interface LogEntry {
  id: string;
  type: 'info' | 'error' | 'success';
  message: string;
  timestamp: Date;
}

interface LogsPanelProps {
  logs: LogEntry[];
}

export const LogsPanel = ({ logs }: LogsPanelProps) => {
  const getIcon = (type: LogEntry['type']) => {
    switch (type) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-destructive" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-success" />;
      default:
        return <Info className="w-4 h-4 text-primary" />;
    }
  };

  return (
    <Card className="p-6 shadow-medium">
      <h3 className="text-lg font-semibold mb-4 text-foreground">Activity Log</h3>
      <ScrollArea className="h-[200px]">
        <div className="space-y-2">
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No activity yet</p>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-3 p-2 rounded-md bg-secondary/30 text-sm"
              >
                <div className="flex-shrink-0 mt-0.5">{getIcon(log.type)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-foreground">{log.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {log.timestamp.toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </Card>
  );
};
