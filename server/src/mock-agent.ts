import { EventType, type BaseEvent } from '@ag-ui/core';
import { BuiltInAgent } from '@copilotkit/runtime/v2';
import { randomUUID } from 'node:crypto';
import { checkReturnEligibilityFlow, lookupOrderFlow } from './genkit/return-desk.flows.js';

function getActiveRole(context: Array<{ description?: string; value?: string }> | undefined): 'customer' | 'operator' {
  const roleEntry = context?.find((item) => item.description?.toLowerCase().includes('role'));
  return roleEntry?.value === 'customer' ? 'customer' : 'operator';
}

function getMessageText(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => (part && typeof part === 'object' && 'text' in part ? String(part.text) : ''))
      .join(' ');
  }
  return '';
}

function* emitToolCallWithResult(
  parentMessageId: string,
  toolCallName: string,
  args: Record<string, unknown>,
  result: unknown,
): Generator<BaseEvent> {
  const toolCallId = randomUUID();
  yield {
    type: EventType.TOOL_CALL_START,
    toolCallId,
    toolCallName,
    parentMessageId,
  };
  yield {
    type: EventType.TOOL_CALL_ARGS,
    toolCallId,
    delta: JSON.stringify(args),
  };
  yield {
    type: EventType.TOOL_CALL_END,
    toolCallId,
  };
  yield {
    type: EventType.TOOL_CALL_RESULT,
    messageId: randomUUID(),
    toolCallId,
    content: JSON.stringify(result),
    role: 'tool',
  };
}

function* emitTextReply(text: string): Generator<BaseEvent> {
  const messageId = randomUUID();
  yield {
    type: EventType.TEXT_MESSAGE_START,
    messageId,
    role: 'assistant',
  };
  yield {
    type: EventType.TEXT_MESSAGE_CONTENT,
    messageId,
    delta: text,
  };
  yield {
    type: EventType.TEXT_MESSAGE_END,
    messageId,
  };
}

export function createMockReturnDeskAgent(): BuiltInAgent {
  return new BuiltInAgent({
    type: 'custom',
    factory: async function* (ctx) {
      const messages = ctx.input.messages ?? [];
      const lastMessage = messages.at(-1);

      if (lastMessage?.role === 'tool') {
        let parsed: { approved?: boolean; reviewedBy?: string; reason?: string } = {};
        try {
          parsed = JSON.parse(getMessageText(lastMessage.content));
        } catch {
          parsed = {};
        }

        if (parsed.approved) {
          yield* emitTextReply(
            `Refund approved${parsed.reviewedBy ? ` by ${parsed.reviewedBy}` : ''}. The customer has been notified and the refund is now processing.`,
          );
          return;
        }

        yield* emitTextReply(
          `Refund was declined by the support operator${parsed.reason ? ` (${parsed.reason})` : ''}. No refund has been issued.`,
        );
        return;
      }

      const lastUserMessage = [...messages].reverse().find((msg) => msg.role === 'user');
      const userText = getMessageText(lastUserMessage?.content);
      const orderMatch = userText.match(/ORD-\d+/i);
      const orderId = (orderMatch?.[0] ?? 'ORD-1042').toUpperCase();
      const role = getActiveRole(ctx.input.context);
      const hasApproveRefundTool = (ctx.input.tools ?? []).some((tool) => tool.name === 'approveRefund');
      const wantsRefund = /refund|return|damaged|cracked|broken/i.test(userText);

      const parentMessageId = randomUUID();
      const lookup = await lookupOrderFlow({ orderId });
      yield* emitToolCallWithResult(parentMessageId, 'lookupOrder', { orderId }, lookup);

      if (!lookup.found || !lookup.order) {
        yield* emitTextReply(
          lookup.error ?? `I could not find order ${orderId}. Please double-check the order number and try again.`,
        );
        return;
      }

      const eligibility = await checkReturnEligibilityFlow({ orderId });
      yield* emitToolCallWithResult(
        parentMessageId,
        'checkReturnEligibility',
        { orderId },
        eligibility,
      );

      if (!eligibility.eligible) {
        yield* emitTextReply(
          `Order ${orderId} (${lookup.order.itemName}) is not eligible for a return: ${eligibility.reason}`,
        );
        return;
      }

      if (role === 'operator' && hasApproveRefundTool && wantsRefund) {
        const approvalCallId = randomUUID();
        yield {
          type: EventType.TOOL_CALL_START,
          toolCallId: approvalCallId,
          toolCallName: 'approveRefund',
          parentMessageId: randomUUID(),
        };
        yield {
          type: EventType.TOOL_CALL_ARGS,
          toolCallId: approvalCallId,
          delta: JSON.stringify({
            orderId: lookup.order.orderId,
            customerName: lookup.order.customerName,
            itemName: lookup.order.itemName,
            amountUsd: eligibility.maxRefundAmount,
            reason: eligibility.reason,
          }),
        };
        yield {
          type: EventType.TOOL_CALL_END,
          toolCallId: approvalCallId,
        };
        return;
      }

      yield* emitTextReply(
        `Order ${orderId} (${lookup.order.itemName}) is eligible for a $${eligibility.maxRefundAmount} refund. ${eligibility.reason} A support operator can finalize your refund request next.`,
      );
    },
  });
}
