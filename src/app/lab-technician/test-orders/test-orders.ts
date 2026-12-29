
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LabOrder,
  LabOrderItem,
  LabOrderStatus
} from '../../core/services/lab-order';

@Component({
  selector: 'app-test-orders',
  imports: [CommonModule, FormsModule],
  templateUrl: './test-orders.html',
  styleUrl: './test-orders.scss',
})
export class TestOrders implements OnInit {

  orders: LabOrderItem[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';
  startingOrderId: number | null = null;

  searchTerm = '';
  selectedStatus = 'ALL';

  constructor(private labOrderService: LabOrder) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading = true;
    this.errorMessage = '';

    const status = this.selectedStatus === 'ALL'
      ? undefined
      : this.selectedStatus as LabOrderStatus;

    this.labOrderService.getOrders(status).subscribe({
      next: (response) => {
        this.orders = response;
        this.loading = false;
      },
      error: (error) => {
        console.error('Unable to load lab orders:', error);
        this.errorMessage = 'Unable to load laboratory orders. Please try again.';
        this.loading = false;
      }
    });
  }

  get filteredOrders(): LabOrderItem[] {
    const term = this.searchTerm.trim().toLowerCase();

    if (!term) {
      return this.orders;
    }

    return this.orders.filter(order =>
      String(order.consultation).includes(term) ||
      String(order.id).includes(term) ||
      order.doctor_name?.toLowerCase().includes(term) ||
      order.lab_test_name?.toLowerCase().includes(term)
    );
  }

  onStatusChange(): void {
    this.loadOrders();
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = 'ALL';
    this.loadOrders();
  }

  startTest(order: LabOrderItem): void {
    if (order.status !== 'ORDERED' || this.startingOrderId !== null) {
      return;
    }

    const confirmed = confirm(
      `Start processing "${order.lab_test_name}" for ${order.patient_name}?`
    );

    if (!confirmed) {
      return;
    }

    this.startingOrderId = order.id;
    this.errorMessage = '';
    this.successMessage = '';

    this.labOrderService.startOrder(order.id).subscribe({
      next: (response) => {
        this.successMessage =
          response.message || 'Test processing started successfully.';

        this.startingOrderId = null;
        this.loadOrders();
      },
      error: (error) => {
        this.startingOrderId = null;

        this.errorMessage =
          error.error?.error ||
          error.error?.detail ||
          'Unable to start this test. Please try again.';

        console.error('Start test error:', error);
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
