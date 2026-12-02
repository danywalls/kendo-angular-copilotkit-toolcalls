import { TestBed } from '@angular/core/testing';
import { provideCopilotKit } from '@copilotkit/angular';
import { App } from './app';
import { RoleService } from './role.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideCopilotKit({ runtimeUrl: '/api/copilotkit' })],
    }).compileComponents();
  });

  it('renders kendo-chat and the Return & Refund Desk heading', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('Return & Refund Desk');
    expect(compiled.querySelector('kendo-chat')).toBeTruthy();
  });

  it('switches between Customer and Support Operator roles', async () => {
    const fixture = TestBed.createComponent(App);
    const roleService = TestBed.inject(RoleService);
    await fixture.whenStable();

    const buttons = fixture.nativeElement.querySelectorAll('.role-btn') as NodeListOf<HTMLButtonElement>;
    expect(roleService.role()).toBe('operator');

    buttons[0].click();
    fixture.detectChanges();
    expect(roleService.role()).toBe('customer');

    buttons[1].click();
    fixture.detectChanges();
    expect(roleService.role()).toBe('operator');
  });
});
