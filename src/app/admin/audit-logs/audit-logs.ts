
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Admin } from '../services/admin';
import { AuditLog } from '../../core/models/admin';

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './audit-logs.html',
  styleUrl: './audit-logs.scss',
})
export class AuditLogs implements OnInit {

  private adminService = inject(Admin);

  auditLogs: AuditLog[] = [];
  filteredLogs: AuditLog[] = [];

  searchTerm = '';
  selectedAction = 'all';

  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadAuditLogs();
  }

  loadAuditLogs(): void {
    this.loading = true;
    this.errorMessage = '';

    this.adminService.getAuditLogs().subscribe({
      next: (response: any) => {
        // Supports both normal arrays and DRF paginated responses.
        this.auditLogs = Array.isArray(response)
          ? response
          : response.results ?? [];

        this.applyFilters();
        this.loading = false;
      },
      error: (error) => {
        console.error('Audit logs loading failed:', error);

        this.errorMessage =
          error.error?.detail ||
          'Unable to load audit logs. Please try again.';

        this.loading = false;
      }
    });
  }

  applyFilters(): void {
    const term = this.searchTerm.trim().toLowerCase();

    this.filteredLogs = this.auditLogs.filter(log => {
      const matchesSearch =
        !term ||
        (log.performed_by_username || '').toLowerCase().includes(term) ||
        (log.target_username || '').toLowerCase().includes(term) ||
        (log.description || '').toLowerCase().includes(term) ||
        (log.action_display || '').toLowerCase().includes(term);

      const matchesAction =
        this.selectedAction === 'all' ||
        log.action === this.selectedAction;

      return matchesSearch && matchesAction;
    });
  }

  get availableActions(): string[] {
    return [...new Set(
      this.auditLogs
        .map(log => log.action)
        .filter((action): action is string => !!action)
    )];
  }

  getActionLabel(action: string): string {
    const log = this.auditLogs.find(item => item.action === action);
    return log?.action_display || action;
  }

  getActionClass(action: string): string {
    const value = action.toLowerCase();

    if (value.includes('create') || value.includes('add')) {
      return 'action-create';
    }

    if (value.includes('update') || value.includes('edit')) {
      return 'action-update';
    }

    if (value.includes('delete') || value.includes('deactivate')) {
      return 'action-delete';
    }

    if (value.includes('reset') || value.includes('password')) {
      return 'action-password';
    }

    return 'action-default';
  }

  formatDate(timestamp: string): string {
    if (!timestamp) return '—';

    const date = new Date(timestamp);

    if (isNaN(date.getTime())) return '—';

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  formatTime(timestamp: string): string {
    if (!timestamp) return '—';

    const date = new Date(timestamp);

    if (isNaN(date.getTime())) return '—';

    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedAction = 'all';
    this.applyFilters();
  }
}
