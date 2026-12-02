import { Component, computed, inject, input } from '@angular/core';
import { AngularToolCall, ToolRenderer } from '@copilotkit/angular';
import { KENDO_LLM_KIT, ToolCallState } from '@progress/kendo-angular-conversational-ui';
import { checkCircleIcon } from '@progress/kendo-svg-icons';
import { RoleService } from '../role.service';
import { parseToolResult } from './tool-result.utils';

export interface ReturnEligibilityArgs extends Record<string, unknown> {
  orderId: string;
}

export interface ReturnEligibilityResult {
  orderId: string;
  eligible: boolean;
  reason: string;
  maxRefundAmount: number;
  error?: string;
}

@Component({
  selector: 'app-return-eligibility-tool',
  imports: [KENDO_LLM_KIT],
  template: `
    <div class="tool-card-wrap">
      <kendo-toolcall
        [label]="labelText()"
        [secondaryLabel]="secondaryLabel()"
        [svgIcon]="checkCircleIcon"
        [state]="toolState()"
        [expandable]="roleService.isOperator()"
        [expanded]="toolState() === 'error'"
        [parameters]="toolCall().args"
        [result]="parsedResult()"
        [errorText]="errorText()"
      >
        <ng-template kendoToolCallParametersTemplate>
          <div class="kv-row">
            <span>Order ID</span>
            <strong>{{ toolCall().args.orderId || 'Pending...' }}</strong>
          </div>
        </ng-template>

        <ng-template kendoToolCallResultTemplate>
          @if (parsedResult(); as result) {
            <div class="kv-grid">
              <div class="kv-row">
                <span>Eligible</span>
                <strong>{{ result.eligible ? 'Yes (within 30 days)' : 'No' }}</strong>
              </div>
              <div class="kv-row">
                <span>Max refund</span>
                <strong>\${{ result.maxRefundAmount }}</strong>
              </div>
              <p class="policy-reason">{{ result.reason }}</p>
            </div>
          }
        </ng-template>

        <ng-template kendoToolCallErrorTemplate>
          <p class="tool-error-msg">{{ errorText() }}</p>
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
        flex-wrap: wrap;
        gap: 8px 16px;
        min-width: 0;
        font-size: 0.85rem;
      }
      .kv-row strong {
        text-align: right;
        overflow-wrap: anywhere;
      }
      .policy-reason,
      .tool-error-msg {
        margin: 4px 0 0;
        font-size: 0.85rem;
      }
    `,
  ],
})
export class ReturnEligibilityToolComponent implements ToolRenderer<ReturnEligibilityArgs> {
  readonly toolCall = input.required<AngularToolCall<ReturnEligibilityArgs>>();
  protected readonly roleService = inject(RoleService);
  protected readonly checkCircleIcon = checkCircleIcon;

  protected readonly parsedResult = computed(() => {
    const call = this.toolCall();
    return call.status === 'complete' ? parseToolResult<ReturnEligibilityResult>(call.result) : null;
  });

  protected readonly toolState = computed<ToolCallState>(() => {
    const call = this.toolCall();
    if (call.status !== 'complete') {
      return 'active';
    }
    const result = this.parsedResult();
    if (!result || result.error) {
      return 'error';
    }
    return 'completed';
  });

  protected readonly labelText = computed(() =>
    this.roleService.isOperator() ? 'checkReturnEligibility' : 'Checking 30-day policy',
  );

  protected readonly secondaryLabel = computed(() => {
    const result = this.parsedResult();
    if (result) {
      return result.eligible ? 'Eligible' : 'Outside return window';
    }
    return this.toolCall().args.orderId ?? '';
  });

  protected readonly errorText = computed(() => {
    const result = this.parsedResult();
    return result?.error ?? 'Could not evaluate return eligibility.';
  });
}
