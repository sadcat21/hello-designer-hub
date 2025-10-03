import { useState } from 'react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Card } from './ui/card';
import { Send } from 'lucide-react';

interface PromptEditorProps {
  onSend: (prompt: string) => Promise<void>;
  isLoading: boolean;
  disabled: boolean;
}

export const PromptEditor = ({ onSend, isLoading, disabled }: PromptEditorProps) => {
  const [prompt, setPrompt] = useState('');

  const handleSend = async () => {
    if (!prompt.trim()) return;
    await onSend(prompt);
    setPrompt('');
  };

  return (
    <Card className="p-6 shadow-medium">
      <h3 className="text-lg font-semibold mb-4 text-foreground">Send Prompt</h3>
      <div className="space-y-4">
        <Textarea
          placeholder="Enter your prompt here..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={isLoading || disabled}
          className="min-h-[150px] resize-y"
        />
        <Button
          onClick={handleSend}
          disabled={!prompt.trim() || isLoading || disabled}
          className="w-full bg-gradient-primary hover:opacity-90 transition-opacity"
        >
          <Send className="w-4 h-4 mr-2" />
          {isLoading ? 'Sending...' : 'Send Prompt'}
        </Button>
      </div>
    </Card>
  );
};
