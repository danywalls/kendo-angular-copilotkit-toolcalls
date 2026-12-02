import type { Message } from '@copilotkit/angular';
import type { User } from '@progress/kendo-angular-conversational-ui';
import { mapAgentMessagesToKendo } from './chat-message.mapper';

describe('mapAgentMessagesToKendo', () => {
  const user: User = { id: 'operator', name: 'Support Operator' };
  const assistant: User = { id: 'assistant', name: 'Return Desk Agent' };

  it('filters out tool messages and preserves tool-only assistant turns', () => {
    const messages: Message[] = [
      { id: 'u1', role: 'user', content: 'Check ORD-1042' },
      {
        id: 'a1',
        role: 'assistant',
        content: '',
        toolCalls: [
          {
            id: 'tc1',
            type: 'function',
            function: { name: 'lookupOrder', arguments: '{"orderId":"ORD-1042"}' },
          },
        ],
      },
      {
        id: 't1',
        role: 'tool',
        toolCallId: 'tc1',
        content: '{"found":true}',
      },
      {
        id: 'a2',
        role: 'assistant',
        content: 'Order ORD-1042 is eligible for a return.',
      },
    ];

    const mapped = mapAgentMessagesToKendo(messages, false, user, assistant);

    expect(mapped).toHaveLength(3);
    expect(mapped[0].text).toBe('Check ORD-1042');
    expect(mapped[1].id).toBe('a1');
    expect(mapped[1].dataItem?.toolCalls).toHaveLength(1);
    expect(mapped[2].text).toBe('Order ORD-1042 is eligible for a return.');
  });

  it('appends a typing indicator while running after a user message', () => {
    const messages: Message[] = [{ id: 'u1', role: 'user', content: 'Check ORD-1042' }];

    const mapped = mapAgentMessagesToKendo(messages, true, user, assistant);

    expect(mapped).toHaveLength(2);
    expect(mapped[1].typing).toBe(true);
  });
});
