
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  LabResult,
  LabResultData,
  CreateLabResultRequest
} from '../../core/services/lab-result';

import {
  LabOrder,
  LabOrderItem
} from '../../core/services/lab-order';

@Component({
  selector: 'app-test-results',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './test-results.html',
  styleUrl: './test-results.scss',
})
export class TestResults implements OnInit {

  results: LabResultData[] = [];
  pendingOrders: LabOrderItem[] = [];

  isLoading = false;
  isLoadingOrders = false;
  isSaving = false;

  errorMessage = '';
  successMessage = '';

  releasingOrderId: number | null = null;

  showResultForm = false;
  selectedOrderId: number | null = null;

  resultForm: CreateLabResultRequest = {
    result_value: '',
    units: '',
    reference_range: '',
    technician_notes: ''
  };

  constructor(
    private labResultService: LabResult,
    private labOrderService: LabOrder
  ) {}

  ngOnInit(): void {
    this.loadResults();
    this.loadPendingOrders();
  }

  loadResults(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.labResultService.getResults().subscribe({
      next: (data) => {
        this.results = data;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading lab results:', error);
        this.errorMessage = 'Unable to load lab results.';
        this.isLoading = false;
      }
    });
  }

  loadPendingOrders(): void {
    this.isLoadingOrders = true;

    this.labOrderService.getOrders('IN_PROGRESS').subscribe({
      next: (data) => {
        this.pendingOrders = data;
        this.isLoadingOrders = false;
      },
      error: (error) => {
        console.error('Error loading in-progress orders:', error);
        this.errorMessage = 'Unable to load orders for result entry.';
        this.isLoadingOrders = false;
      }
    });
  }

  openResultForm(orderId: number): void {
    this.selectedOrderId = orderId;

    this.resultForm = {
      result_value: '',
      units: '',
      reference_range: '',
      technician_notes: ''
    };

    this.errorMessage = '';
    this.successMessage = '';
    this.showResultForm = true;
  }

  closeResultForm(): void {
    this.showResultForm = false;
    this.selectedOrderId = null;
  }

  submitResult(): void {
    if (!this.selectedOrderId) {
      this.errorMessage = 'Please select a valid lab order.';
      return;
    }

    if (!this.resultForm.result_value.trim()) {
      this.errorMessage = 'Please enter the test result.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.labResultService
      .recordResult(this.selectedOrderId, this.resultForm)
      .subscribe({
        next: () => {
          this.successMessage =
            `Result for Order #${this.selectedOrderId} saved successfully.`;

          this.isSaving = false;
          this.closeResultForm();

          this.loadResults();
          this.loadPendingOrders();
        },
        error: (error) => {
          console.error('Error recording lab result:', error);

          this.errorMessage =
            error.error?.error ||
            'Unable to save the test result.';

          this.isSaving = false;
        }
      });
  }

  releaseResult(result: LabResultData): void {
    const confirmed = confirm(
      `Are you sure you want to release the result for Order #${result.lab_order}?`
    );

    if (!confirmed) return;

    this.releasingOrderId = result.lab_order;
    this.errorMessage = '';
    this.successMessage = '';

    this.labResultService.releaseResult(result.lab_order).subscribe({
      next: () => {
        this.successMessage =
          `Result for Order #${result.lab_order} released successfully.`;

        this.releasingOrderId = null;
        this.loadResults();
        this.loadPendingOrders();
      },
      error: (error) => {
        console.error('Error releasing result:', error);

        this.errorMessage =
          error.error?.error || 'Unable to release the result.';

        this.releasingOrderId = null;
      }
    });
  }
}
