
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

  prescriptions: any[] = [];

  selectedPrescriptionId: number | null = null;

  preview: any = null;

  amountReceived: number | null = null;

  paymentMethod = 'CASH';

  transactionReference = '';

  searchText = '';

  selectedStatus = 'ALL';

  loading = false;
  previewLoading = false;
  saving = false;

  errorMessage = '';
  successMessage = '';

  constructor(private paymentsService: Payments) {}

  ngOnInit(): void {
    this.loadPayments();
    this.loadPrescriptions();
  }

  loadPayments(): void {

    this.loading = true;

    this.paymentsService.getPayments().subscribe({

      next: data => {

        this.payments = data.results ?? data;

        this.filterPayments();

        this.loading = false;
      },

      error: () => {

        this.errorMessage =
          'Unable to load payment records.';

        this.loading = false;
      }
    });
  }

  loadPrescriptions(): void {

    this.paymentsService.getPrescriptions().subscribe({

      next: data => {

        this.prescriptions = data.results ?? data;
      },

      error: () => {

        this.errorMessage =
          'Unable to load prescriptions.';
      }
    });
  }

  onPrescriptionChange(): void {

    this.preview = null;

    this.amountReceived = null;

    this.errorMessage = '';
    this.successMessage = '';

    if (!this.selectedPrescriptionId) {
      return;
    }

    this.previewLoading = true;

    this.paymentsService
      .getPaymentPreview(this.selectedPrescriptionId)
      .subscribe({

        next: data => {

          this.preview = data;

          this.previewLoading = false;
        },

        error: error => {

          this.errorMessage =
            error.error?.error ||
            'Unable to calculate prescription amount.';

          this.previewLoading = false;
        }
      });
  }

  recordPayment(): void {

    if (
      !this.selectedPrescriptionId ||
      this.amountReceived === null ||
      this.amountReceived <= 0
    ) {

      this.errorMessage =
        'Select a prescription and enter a valid amount received.';

      return;
    }

    if (
      this.amountReceived >
      Number(this.preview?.maximum_additional_payment ?? 0)
    ) {

      this.errorMessage =
        `Amount cannot exceed ₹${this.preview.maximum_additional_payment}.`;

      return;
    }

    this.saving = true;

    this.errorMessage = '';
    this.successMessage = '';

    this.paymentsService.collectPayment({

      prescription: this.selectedPrescriptionId,

      amount: this.amountReceived,

      payment_method: this.paymentMethod,

      transaction_reference: this.transactionReference

    }).subscribe({

      next: response => {

        this.successMessage =
          response.message ||
          'Payment recorded successfully.';

        this.amountReceived = null;

        this.transactionReference = '';

        this.saving = false;

        this.onPrescriptionChange();

        this.loadPayments();
      },

      error: error => {

        this.errorMessage =
          error.error?.error ||
          'Unable to record payment.';

        this.saving = false;
      }
    });
  }

  filterPayments(): void {

    const search = this.searchText
      .toLowerCase()
      .trim();

    this.filteredPayments = this.payments.filter(payment => {

      const matchesSearch =
        String(payment.id).includes(search) ||
        String(payment.prescription)
          .toLowerCase()
          .includes(search) ||
        String(payment.transaction_reference ?? '')
          .toLowerCase()
          .includes(search);

      const matchesStatus =
        this.selectedStatus === 'ALL' ||
        payment.payment_status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }
}
