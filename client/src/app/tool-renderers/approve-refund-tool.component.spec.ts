import { TestBed } from '@angular/core/testing';
import { HumanInTheLoopToolCall } from '@copilotkit/angular';
import { ApproveRefundArgs, ApproveRefundToolComponent } from './approve-refund-tool.component';

describe('ApproveRefundToolComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApproveRefundToolComponent],
    }).compileComponents();
  });

  it('renders awaitingApproval actions and calls respond on Approve and Reject clicks', async () => {
    const respondCalls: unknown[] = [];
    const fixture = TestBed.createComponent(ApproveRefundToolComponent);
    const call: HumanInTheLoopToolCall<ApproveRefundArgs> = {
      name: 'approveRefund',
      args: {
        orderId: 'ORD-1042',
        customerName: 'Elena Navarro',
        itemName: 'Noise-Cancelling Headphones Pro',
        amountUsd: 249,
        reason: 'Delivered 6 days ago, within the 30-day return window.',
      },
      status: 'executing',
      result: undefined,
      respond: (result) => {
        respondCalls.push(result);
      },
    };
    fixture.componentRef.setInput('toolCall', call);
    await fixture.whenStable();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    );
    const approveBtn = buttons.find((btn) => btn.textContent?.includes('Approve'));
    const rejectBtn = buttons.find((btn) => btn.textContent?.includes('Reject'));

    expect(approveBtn).toBeTruthy();
    expect(rejectBtn).toBeTruthy();

    approveBtn?.click();
    rejectBtn?.click();

    expect(respondCalls).toEqual([
      { approved: true, reviewedBy: 'Support Operator' },
      {
        approved: false,
        reviewedBy: 'Support Operator',
        reason: 'Refund rejected by support operator.',
      },
    ]);
  });
});
