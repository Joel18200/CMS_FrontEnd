
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  LabOrder,
  TodayLabOrder
} from '../../core/services/lab-order';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {

  today = new Date();

  orders: TodayLabOrder[] = [];

  loading = true;
  error = false;
  totalOrders = 0;

  constructor(private labOrderService: LabOrder) {}

  get stats() {
    return [
      {
        title: "Today's Lab Orders",
        value: this.loading ? '...' : this.totalOrders,
        description: 'Orders received today',
      },
      {
        title: 'Pending Orders',
        value: this.loading
          ? '...'
          : this.orders.filter(o => o.status === 'ORDERED').length,
        description: 'Waiting to be processed',
      },
      {
        title: 'Tests In Progress',
        value: this.loading
          ? '...'
          : this.orders.filter(o => o.status === 'IN_PROGRESS').length,
        description: 'Currently being processed',
      },
      {
        title: 'Completed Tests',
        value: this.loading
          ? '...'
          : this.orders.filter(o => o.status === 'COMPLETED').length,
        description: 'Completed today',
      }
    ];
  }

  quickActions = [
    {
      title: 'Test Orders',
      description: 'View and process incoming orders',
      icon: 'fa-clipboard-list',
      route: '/lab-technician/test-orders'
    },
    {
      title: 'Lab Tests',
      description: 'View available laboratory tests',
      icon: 'fa-flask',
      route: '/lab-technician/lab-tests'
    },
    {
      title: 'Test Results',
      description: 'Manage and release test results',
      icon: 'fa-file-medical',
      route: '/lab-technician/test-results'
    }
  ];

  ngOnInit(): void {
    this.loadTodayOrders();
  }

  loadTodayOrders(): void {
    this.loading = true;
    this.error = false;

    this.labOrderService.getTodayOrders().subscribe({
      next: (response) => {
        this.orders = response.orders ?? [];
        this.totalOrders = response.total_orders ?? this.orders.length;
        this.loading = false;
      },
      error: (error) => {
        console.error('Lab orders API error:', error);
        this.error = true;
        this.loading = false;
      }
    });
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      ORDERED: 'Pending',
      IN_PROGRESS: 'In Progress',
      COMPLETED: 'Completed',
      CANCELLED: 'Cancelled'
    };

    return labels[status] || status;
  }

}
