import { Button } from './ui/button';
import { Card } from './ui/card';
import { RefreshCw, Loader2 } from 'lucide-react';

interface ResponsePanelProps {
  response: string | null;
  credits: number | null;
  isLoadingResponse: boolean;
  isLoadingCredits: boolean;
  onRefreshCredits: () => void;
}

export const ResponsePanel = ({
  response,
  credits,
  isLoadingResponse,
  isLoadingCredits,
  onRefreshCredits,
}: ResponsePanelProps) => {
  return (
    <Card className="p-6 shadow-medium">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-foreground">AI Response</h3>
        {credits !== null && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Credits Used: <span className="font-semibold text-foreground">{credits.toFixed(2)}</span>
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={onRefreshCredits}
              disabled={isLoadingCredits}
            >
              {isLoadingCredits ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
            </Button>
          </div>
        )}
      </div>
      <div className="min-h-[200px] p-4 bg-secondary/30 rounded-md border border-border">
        {isLoadingResponse ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Waiting for response...</span>
          </div>
        ) : response ? (
          <div className="prose prose-sm max-w-none dark:prose-invert">
            <p className="whitespace-pre-wrap text-foreground">{response}</p>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-muted-foreground mb-2">No response yet. Send a prompt to get started.</p>
            <p className="text-xs text-muted-foreground/60">Note: Response content may not be available due to API limitations</p>
          </div>
        )}
      </div>
    </Card>
  );
};
