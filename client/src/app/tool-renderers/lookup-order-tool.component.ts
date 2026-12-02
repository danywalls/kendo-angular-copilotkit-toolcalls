import { Component, computed, inject, input } from '@angular/core';
import { AngularToolCall, ToolRenderer } from '@copilotkit/angular';
import { KENDO_LLM_KIT, ToolCallState } from '@progress/kendo-angular-conversational-ui';
import { searchIcon } from '@progress/kendo-svg-icons';
import { RoleService } from '../role.service';
import { parseToolResult } from './tool-result.utils';

export interface LookupOrderArgs extends Record<string, unknown> {
  orderId: string;
}

export interface LookupOrderResult {
  found: boolean;
  order?: {
    orderId: string;
    customerName: string;
    itemName: string;
    amountUsd: number;
    deliveredDaysAgo: number;
    status: string;
  };
  error?: string;
}

@Component({
  selector: 'app-lookup-order-tool',
  imports: [KENDO_LLM_KIT],
  template: `
    <div class="tool-card-wrap">
      <kendo-toolcall
        [label]="labelText()"
        [secondaryLabel]="secondaryLabel()"
        [svgIcon]="searchIcon"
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
          @if (parsedResult()?.order; as order) {
            <div class="kv-grid">
              <div class="kv-row">
                <span>Customer</span>
                <strong>{{ order.customerName }}</strong>
              </div>
              <div class="kv-row">
                <span>Item</span>
                <strong>{{ order.itemName }}</strong>
              </div>
              <div class="kv-row">
                <span>Total</span>
                <strong>\${{ order.amountUsd }}</strong>
              </div>
              <div class="kv-row">
                <span>Delivered</span>
                <strong>{{ order.deliveredDaysAgo }} days ago</strong>
              </div>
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
      .tool-error-msg {
        margin: 0;
        font-size: 0.85rem;
      }
    `,
  ],
})
export class LookupOrderToolComponent implements ToolRenderer<LookupOrderArgs> {
  readonly toolCall = input.required<AngularToolCall<LookupOrderArgs>>();
  protected readonly roleService = inject(RoleService);
  protected readonly searchIcon = searchIcon;

  protected readonly parsedResult = computed(() => {
    const call = this.toolCall();
    return call.status === 'complete' ? parseToolResult<LookupOrderResult>(call.result) : null;
  });

  protected readonly toolState = computed<ToolCallState>(() => {
    const call = this.toolCall();
    if (call.status !== 'complete') {
      return 'active';
    }
    const result = this.parsedResult();
    if (!result || !result.found) {
      return 'error';
    }
    return 'completed';
  });

  protected readonly labelText = computed(() =>
    this.roleService.isOperator() ? 'lookupOrder' : 'Checking order',
  );

  protected readonly secondaryLabel = computed(() => {
    const orderId = this.toolCall().args.orderId;
    const result = this.parsedResult();
    if (!this.roleService.isOperator() && result?.order) {
      return `${result.order.orderId} · ${result.order.itemName}`;
    }
    return orderId ?? '';
  });

  protected readonly errorText = computed(() => {
    const result = this.parsedResult();
    return result?.error ?? 'Order could not be found.';
  });
}
