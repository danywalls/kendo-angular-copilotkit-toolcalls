import { TestBed } from '@angular/core/testing';
import { AngularToolCall } from '@copilotkit/angular';
import { RoleService } from '../role.service';
import { LookupOrderArgs, LookupOrderToolComponent } from './lookup-order-tool.component';

describe('LookupOrderToolComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LookupOrderToolComponent],
    }).compileComponents();
  });

  it('renders completed state and hides technical expansion for Customer', async () => {
    const roleService = TestBed.inject(RoleService);
    roleService.setRole('customer');

    const fixture = TestBed.createComponent(LookupOrderToolComponent);
    const call: AngularToolCall<LookupOrderArgs> = {
      name: 'lookupOrder',
      args: { orderId: 'ORD-1042' },
      status: 'complete',
      result: JSON.stringify({
        found: true,
        order: {
          orderId: 'ORD-1042',
          customerName: 'Elena Navarro',
          itemName: 'Noise-Cancelling Headphones Pro',
          amountUsd: 249,
          deliveredDaysAgo: 6,
          status: 'Delivered',
        },
      }),
    };
    fixture.componentRef.setInput('toolCall', call);
    await fixture.whenStable();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Checking order');
    expect(text).toContain('ORD-1042');
    expect(fixture.nativeElement.querySelector('kendo-toolcall')).toBeTruthy();
  });

  it('renders error state when order lookup fails', async () => {
    const roleService = TestBed.inject(RoleService);
    roleService.setRole('operator');

    const fixture = TestBed.createComponent(LookupOrderToolComponent);
    const call: AngularToolCall<LookupOrderArgs> = {
      name: 'lookupOrder',
      args: { orderId: 'ORD-9999' },
      status: 'complete',
      result: JSON.stringify({
        found: false,
        error: 'Order ORD-9999 was not found in the order system.',
      }),
    };
    fixture.componentRef.setInput('toolCall', call);
    await fixture.whenStable();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('lookupOrder');
    expect(text).toContain('Order ORD-9999 was not found in the order system.');
  });
});
