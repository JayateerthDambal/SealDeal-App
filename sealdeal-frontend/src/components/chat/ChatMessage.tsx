import ReactMarkdown from 'react-markdown';
import agentIcon from '../../assets/agent-seal-icon.png';
import { Message } from '../../types';

interface ChatMessageProps {
  message?: Message;
  isLoading?: boolean;
}

export default function ChatMessage({ message, isLoading = false }: ChatMessageProps) {
  if (isLoading) {
    return (
      <div className="flex items-start gap-4">
        <img src={agentIcon} className="h-8 w-8 rounded-full" alt="Agent Seal" />
        <div className="rounded-lg p-3 bg-secondary animate-pulse">
            <div className="h-2.5 w-12 bg-muted rounded-full"></div>
        </div>
      </div>
    );
  }

  if (!message) return null;

  const isUser = message.role === 'user';

  return (
    <div className={`flex items-start gap-4 ${isUser ? 'justify-end' : ''}`}>
      {!isUser && <img src={agentIcon} className="h-8 w-8 rounded-full" alt="Agent Seal" />}
      <div className={`rounded-lg p-3 max-w-[80%] ${isUser ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>
        <div className="prose prose-sm dark:prose-invert text-foreground max-w-none">
          <ReactMarkdown>{message.content}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}

