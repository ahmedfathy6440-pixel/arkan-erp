import type { Role } from './types';

/** v1 demo roles. They are enforced in the browser only. Real authentication arrives with the backend in v2. */
export type Perm =
  | 'dashboard' | 'alerts' | 'units.view' | 'units.edit' | 'clients.view' | 'clients.edit' | 'contracts.view' | 'contracts.create' | 'contracts.manage'
  | 'payments' | 'accounting' | 'reports' | 'hr' | 'hr.edit' | 'attendance' | 'leave.approve' | 'payroll' | 'settings' | 'portal';

const ROLE: Record<Exclude<Role, 'owner'>, Perm[]> = {
  manager: ['dashboard', 'alerts', 'units.view', 'units.edit', 'clients.view', 'clients.edit', 'contracts.view', 'contracts.create', 'contracts.manage', 'reports', 'hr', 'attendance', 'leave.approve'],
  accountant: ['dashboard', 'alerts', 'units.view', 'clients.view', 'contracts.view', 'payments', 'accounting', 'reports', 'hr', 'payroll'],
  reception: ['dashboard', 'alerts', 'units.view', 'clients.view', 'clients.edit', 'contracts.view', 'contracts.create', 'attendance'],
  employee: ['portal'],
};
export const can = (role: Role, p: Perm) => (role === 'owner' ? p !== 'portal' : ROLE[role].includes(p));
export const ROLE_NAME: Record<Role, string> = { owner: 'Owner', manager: 'Center manager', accountant: 'Accountant', reception: 'Receptionist', employee: 'Employee' };
export const ROLE_ABOUT: Record<Role, string> = {
  owner: 'Everything, including settings and users', manager: 'Units, clients, contracts, alerts and reports', accountant: 'Invoices, payments, cheques and payroll',
  reception: 'Clients, new contracts, alerts and check-in', employee: 'Own attendance, leave and payslips',
};
