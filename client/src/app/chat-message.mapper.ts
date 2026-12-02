import type { AssistantMessage, Message } from '@copilotkit/angular';
import type { Message as KendoMessage, User } from '@progress/kendo-angular-conversational-ui';

function extractText(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => (part && typeof part === 'object' && 'text' in part ? String(part.text) : ''))
      .join('')
      .trim();
  }

  return '';
}

export function mapAgentMessagesToKendo(
  messages: Message[],
  isRunning: boolean,
  currentUser: User,
  assistantUser: User,
): KendoMessage[] {
  const mapped: KendoMessage[] = [];

  for (const msg of messages) {
    if (msg.role === 'user') {
      const text = extractText(msg.content);
      if (text) {
        mapped.push({
          id: msg.id,
          author: currentUser,
          text,
        });
      }
      continue;
    }

    if (msg.role === 'assistant') {
      const assistantMsg = msg as AssistantMessage;
      const text = extractText(assistantMsg.content);
      const hasToolCalls = (assistantMsg.toolCalls?.length ?? 0) > 0;

      if (!text && !hasToolCalls) {
        continue;
      }

      mapped.push({
        id: assistantMsg.id,
        author: assistantUser,
        text: text || undefined,
        dataItem: assistantMsg,
      });
    }
  }

  const lastMessage = mapped.at(-1);
  if (isRunning && lastMessage?.author.id === currentUser.id) {
    mapped.push({
      id: 'typing-indicator',
      author: assistantUser,
      typing: true,
    });
  }

  return mapped;
}
