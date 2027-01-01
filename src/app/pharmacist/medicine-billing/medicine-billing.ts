import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, CurrencyPipe } from '@angular/common';
import { Billing } from '../services/billing';

@Component({
  selector: 'app-medicine-billing',
  imports: [FormsModule, DatePipe, CurrencyPipe],
  templateUrl: './medicine-billing.html',
  styleUrl: './medicine-billing.scss',
})
export class MedicineBilling {

  billId: number | null = null;
  bill: any = null;

  loading = false;
  errorMessage = '';

  constructor(private billingService: Billing) {}

  searchBill(): void {
    if (!this.billId || this.billId <= 0) {
      this.errorMessage = 'Please enter a valid bill ID.';
      this.bill = null;
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.bill = null;

    this.billingService.getBill(this.billId).subscribe({
      next: data => {
        this.bill = data;
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.errorMessage =
          error.error?.detail ||
          'Bill not found or unable to load bill details.';
      }
    });
  }

  clearBill(): void {
    this.bill = null;
    this.billId = null;
    this.errorMessage = '';
  }
}