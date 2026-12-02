import { Component, computed, input } from '@angular/core';
import { HumanInTheLoopToolCall, HumanInTheLoopToolRenderer } from '@copilotkit/angular';
import {
  KENDO_LLM_KIT,
  ToolCallActionEvent,
  ToolCallState,
} from '@progress/kendo-angular-conversational-ui';
import { dollarIcon } from '@progress/kendo-svg-icons';
import { parseToolResult } from './tool-result.utils';

export interface ApproveRefundArgs extends Record<string, unknown> {
  orderId: string;
  customerName: string;
  itemName: string;
  amountUsd: number;
  reason: string;
}

export interface ApproveRefundDecision {
  approved: boolean;
  reviewedBy?: string;
  reason?: string;
}

@Component({
  selector: 'app-approve-refund-tool',
  imports: [KENDO_LLM_KIT],
  template: `
    <div class="tool-card-wrap">
      <kendo-toolcall
        label="approveRefund"
        [secondaryLabel]="secondaryLabel()"
        [svgIcon]="dollarIcon"
        [state]="toolState()"
        [expandable]="true"
        [expanded]="toolState() === 'awaitingApproval' || toolState() === 'error'"
        [approvalText]="approvalText()"
        [parameters]="toolCall().args"
        [result]="parsedDecision()"
        [errorText]="errorText()"
        (action)="onAction($event)"
      >
        <ng-template kendoToolCallParametersTemplate>
          <div class="kv-grid">
            <div class="kv-row">
              <span>Order</span>
              <strong>{{ toolCall().args.orderId }}</strong>
            </div>
            <div class="kv-row">
              <span>Customer</span>
              <strong>{{ toolCall().args.customerName }}</strong>
            </div>
            <div class="kv-row">
              <span>Amount</span>
              <strong>\${{ toolCall().args.amountUsd }}</strong>
            </div>
          </div>
        </ng-template>

        <ng-template kendoToolCallResultTemplate>
          @if (parsedDecision(); as decision) {
            <div class="kv-grid">
              <div class="kv-row">
                <span>Decision</span>
                <strong>{{ decision.approved ? 'Approved' : 'Rejected' }}</strong>
              </div>
              @if (decision.reviewedBy) {
                <div class="kv-row">
                  <span>Reviewed by</span>
                  <strong>{{ decision.reviewedBy }}</strong>
                </div>
              }
            </div>
          }
        </ng-template>
      </kendo-toolcall>
    </div>
  `,
  styles: [
    `
      .tool-card-wrap {
        margin: 8px 0;
      }
      .kv-grid {
        display: grid;
        gap: 6px;
      }
      .kv-row {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        font-size: 0.85rem;
      }
    `,
  ],
})
export class ApproveRefundToolComponent implements HumanInTheLoopToolRenderer<ApproveRefundArgs> {
  readonly toolCall = input.required<HumanInTheLoopToolCall<ApproveRefundArgs>>();
  protected readonly dollarIcon = dollarIcon;

  protected readonly parsedDecision = computed(() => {
    const call = this.toolCall();
    return call.status === 'complete' ? parseToolResult<ApproveRefundDecision>(call.result) : null;
  });

  protected readonly toolState = computed<ToolCallState>(() => {
    const call = this.toolCall();
    if (call.status === 'in-progress') {
      return 'active';
    }
    if (call.status === 'executing') {
      return 'awaitingApproval';
    }
    const decision = this.parsedDecision();
    return decision?.approved ? 'completed' : 'error';
  });

  protected readonly secondaryLabel = computed(() => {
    const args = this.toolCall().args;
    const orderId = args.orderId ?? '';
    const amount = args.amountUsd !== undefined ? `$${args.amountUsd}` : '';
    return [orderId, amount].filter(Boolean).join(' · ');
  });

  protected readonly approvalText = computed(() => {
    const args = this.toolCall().args;
    return `Approve $${args.amountUsd ?? 0} refund for ${args.customerName ?? 'customer'} (${args.itemName ?? 'order'})?`;
  });

  protected readonly errorText = computed(() => {
    const decision = this.parsedDecision();
    return decision?.reason ?? 'Refund rejected by support operator.';
  });

  protected onAction(event: ToolCallActionEvent): void {
    const approved = event.action === 'approve';
    this.toolCall().respond({
      approved,
      reviewedBy: 'Support Operator',
      ...(approved ? {} : { reason: 'Refund rejected by support operator.' }),
    });
  }
}
