import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, CurrencyPipe } from '@angular/common';
import { Payments } from '../services/payments';

@Component({
  selector: 'app-medicine-payments',
  imports: [FormsModule, DatePipe, CurrencyPipe],
  templateUrl: './medicine-payments.html',
  styleUrl: './medicine-payments.scss',
})
export class MedicinePayments implements OnInit {

  payments: any[] = [];
  filteredPayments: any[] = [];

  searchText = '';
  selectedStatus = 'ALL';
  loading = false;
  errorMessage = '';

  constructor(private paymentsService: Payments) {}

  ngOnInit(): void {
    this.loadPayments();
  }

  loadPayments(): void {
    this.loading = true;
    this.errorMessage = '';

    this.paymentsService.getPayments().subscribe({
      next: data => {
        this.payments = data.results ?? data;
        this.filterPayments();
        this.loading = false;
      },
      error: error => {
        console.error(error);
        this.errorMessage = 'Unable to load payment records.';
        this.loading = false;
      }
    });
  }

  filterPayments(): void {
    const search = this.searchText.toLowerCase().trim();

    this.filteredPayments = this.payments.filter(payment => {
      const matchesSearch =
        String(payment.id).includes(search) ||
        String(payment.prescription).toLowerCase().includes(search) ||
        String(payment.transaction_reference ?? '').toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'ALL' ||
        payment.payment_status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }
}