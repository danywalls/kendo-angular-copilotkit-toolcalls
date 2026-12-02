import { Injectable, computed, signal } from '@angular/core';

export type ChatRole = 'customer' | 'operator';

@Injectable({ providedIn: 'root' })
export class RoleService {
  readonly role = signal<ChatRole>('operator');
  readonly isOperator = computed(() => this.role() === 'operator');

  setRole(role: ChatRole): void {
    this.role.set(role);
  }
}
