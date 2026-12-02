import { Component, computed, inject } from '@angular/core';
import {
  CopilotKit,
  RenderToolCalls,
  connectAgentContext,
  injectAgentStore,
  registerHumanInTheLoop,
  registerRenderToolCall,
} from '@copilotkit/angular';
import {
  ChatSuggestion,
  KENDO_CHAT,
  Message as KendoMessage,
  SendMessageEvent,
  User,
} from '@progress/kendo-angular-conversational-ui';
import { z } from 'zod';
import { mapAgentMessagesToKendo } from './chat-message.mapper';
import { ChatRole, RoleService } from './role.service';
import { ApproveRefundToolComponent } from './tool-renderers/approve-refund-tool.component';
import { LookupOrderToolComponent } from './tool-renderers/lookup-order-tool.component';
import { ReturnEligibilityToolComponent } from './tool-renderers/return-eligibility-tool.component';

const CUSTOMER_USER: User = { id: 'customer', name: 'Customer' };
const OPERATOR_USER: User = { id: 'operator', name: 'Support Operator' };
const ASSISTANT_USER: User = { id: 'assistant', name: 'Return Desk Agent' };

const CUSTOMER_SUGGESTIONS: ChatSuggestion[] = [
  { id: 'c1', text: 'Can I return order ORD-1042? My headphones arrived cracked.' },
  { id: 'c2', text: 'Is order ORD-1089 still eligible for a return?' },
  { id: 'c3', text: 'Check my order ORD-9999.' },
];

const OPERATOR_SUGGESTIONS: ChatSuggestion[] = [
  { id: 'o1', text: 'Process a refund for order ORD-1042 (cracked headphones).' },
  { id: 'o2', text: 'Check return eligibility for order ORD-1089.' },
  { id: 'o3', text: 'Look up order ORD-9999.' },
];

@Component({
  selector: 'app-root',
  imports: [KENDO_CHAT, RenderToolCalls],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly copilotKit = inject(CopilotKit);
  protected readonly roleService = inject(RoleService);
  protected readonly agentStore = injectAgentStore('default');

  protected readonly currentUser = computed<User>(() =>
    this.roleService.isOperator() ? OPERATOR_USER : CUSTOMER_USER,
  );

  protected readonly suggestions = computed<ChatSuggestion[]>(() =>
    this.roleService.isOperator() ? OPERATOR_SUGGESTIONS : CUSTOMER_SUGGESTIONS,
  );

  protected readonly kendoMessages = computed<KendoMessage[]>(() => {
    const store = this.agentStore();
    return mapAgentMessagesToKendo(
      store.messages(),
      store.isRunning(),
      this.currentUser(),
      ASSISTANT_USER,
    );
  });

  constructor() {
    connectAgentContext(() => ({
      description: 'Active chat persona role (customer or operator)',
      value: this.roleService.role(),
    }));

    registerRenderToolCall({
      name: 'lookupOrder',
      args: z.object({ orderId: z.string() }),
      component: LookupOrderToolComponent,
    });

    registerRenderToolCall({
      name: 'checkReturnEligibility',
      args: z.object({ orderId: z.string() }),
      component: ReturnEligibilityToolComponent,
    });

    registerHumanInTheLoop({
      name: 'approveRefund',
      description: 'Request human support operator approval before issuing a refund.',
      parameters: z.object({
        orderId: z.string(),
        customerName: z.string(),
        itemName: z.string(),
        amountUsd: z.number(),
        reason: z.string(),
      }),
      component: ApproveRefundToolComponent,
    });
  }

  protected setRole(role: ChatRole): void {
    this.roleService.setRole(role);
  }

  protected onSendMessage(event: SendMessageEvent): void {
    const text = event.message.text?.trim();
    if (text) {
      void this.sendPrompt(text);
    }
  }

  protected onSuggestionExecute(suggestion: ChatSuggestion): void {
    void this.sendPrompt(suggestion.text);
  }

  private async sendPrompt(text: string): Promise<void> {
    const store = this.agentStore();
    if (store.isRunning()) {
      return;
    }

    store.agent.addMessage({
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
    });
    type RunAgentParam = Parameters<CopilotKit['core']['runAgent']>[0]['agent'];
    await this.copilotKit.core.runAgent({
      agent: store.agent as unknown as RunAgentParam,
    });
  }
}
