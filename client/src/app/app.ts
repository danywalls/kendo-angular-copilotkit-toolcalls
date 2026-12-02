import { Component, inject } from '@angular/core';
import {
  CopilotChat,
  connectAgentContext,
  registerHumanInTheLoop,
  registerRenderToolCall,
} from '@copilotkit/angular';
import { z } from 'zod';
import { ChatRole, RoleService } from './role.service';
import { ApproveRefundToolComponent } from './tool-renderers/approve-refund-tool.component';
import { LookupOrderToolComponent } from './tool-renderers/lookup-order-tool.component';
import { ReturnEligibilityToolComponent } from './tool-renderers/return-eligibility-tool.component';

@Component({
  selector: 'app-root',
  imports: [CopilotChat],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly roleService = inject(RoleService);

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
}
