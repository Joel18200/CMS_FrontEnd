
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { Admin } from '../services/admin';
import { AdminDashboard } from '../../core/models/admin';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {

  today = new Date();

  dashboardData: AdminDashboard | null = null;
  loading = true;
  error = false;

  constructor(private adminService: Admin) {}

  get stats() {
    return [
      {
        title: 'Total Staff',
        value: this.loading ? '...' : this.dashboardData?.total_staff ?? 0
      },
      {
        title: 'Doctors',
        value: this.loading ? '...' : this.dashboardData?.total_doctors ?? 0
      },
      {
        title: 'Receptionists',
        value: this.loading ? '...' : this.dashboardData?.total_receptionists ?? 0
      },
      {
        title: 'Pharmacists',
        value: this.loading ? '...' : this.dashboardData?.total_pharmacists ?? 0
      },
      {
        title: 'Lab Technicians',
        value: this.loading ? '...' : this.dashboardData?.total_lab_technicians ?? 0
      },
      {
        title: 'Active Staff',
        value: this.loading ? '...' : this.dashboardData?.active_staff ?? 0
      },
      {
        title: 'Inactive Staff',
        value: this.loading ? '...' : this.dashboardData?.inactive_staff ?? 0
      }
    ];
  }

  quickActions = [
    {
      title: 'Staff Management',
      description: 'Add, update and manage clinic staff',
      icon: 'fa-users',
      route: '/admin/staff'
    },
    {
      title: 'Audit Logs',
      description: 'Review recent system activities',
      icon: 'fa-history',
      route: '/admin/audit-logs'
    }
  ];

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading = true;
    this.error = false;

    this.adminService.getDashboard().subscribe({
      next: (response) => {
        this.dashboardData = response;
        this.loading = false;
      },
      error: (err) => {
        console.error('Admin dashboard API error:', err);
        this.error = true;
        this.loading = false;
      }
    });
  }
}
