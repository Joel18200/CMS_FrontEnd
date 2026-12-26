
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';

import { Consultation as ConsultationService } from '../services/consultation';
import { Dashboard as DashboardService } from '../services/dashboard';

@Component({
  selector: 'app-lab-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lab-orders.html',
  styleUrl: './lab-orders.scss',
})
export class LabOrders implements OnInit {
  private apiUrl = 'http://127.0.0.1:8000/api/doctor';

  consultations: any[] = [];
  appointments: any[] = [];
  labTests: any[] = [];
  labOrders: any[] = [];

  selectedConsultation = '';
  selectedLabTest = '';

  selectedOrder: any = null;

  loading = false;
  saving = false;
  reviewing = false;

  errorMessage = '';
  successMessage = '';

  constructor(
    private http: HttpClient,
    private consultationService: ConsultationService,
    private dashboardService: DashboardService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  private extractArray(response: any): any[] {
    if (Array.isArray(response)) {
      return response;
    }

    if (Array.isArray(response?.results)) {
      return response.results;
    }

    return [];
  }

  loadData(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      consultations: this.consultationService.getConsultations(),
      appointments: this.dashboardService.getTodayAppointments(),
      labTests: this.http.get(`${this.apiUrl}/lab-tests/`),
      labOrders: this.http.get(`${this.apiUrl}/lab-orders/`),
    }).subscribe({
      next: (response) => {
        this.consultations = this.extractArray(response.consultations);
        this.appointments = this.extractArray(response.appointments);
        this.labTests = this.extractArray(response.labTests);
        this.labOrders = this.extractArray(response.labOrders).map(
          (order: any) => this.addPatientDetails(order)
        );

        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading lab orders:', error);
        this.errorMessage = 'Unable to load lab order data.';
        this.loading = false;
      },
    });
  }

  private addPatientDetails(order: any): any {
    const consultation = this.consultations.find(
      (item: any) => item.id === order.consultation
    );

    const appointment = this.appointments.find(
      (item: any) =>
        item.id === consultation?.appointment_id ||
        item.id === consultation?.appointment
    );

    return {
      ...order,
      patient_name: appointment?.patient_name || 'Patient',
      patient_number: appointment?.patient_number || '-',
      diagnosis: consultation?.diagnosis || '-',
      consultation_status: consultation?.status || '',
    };
  }

  saveLabOrder(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.selectedConsultation || !this.selectedLabTest) {
      this.errorMessage = 'Please select a consultation and a lab test.';
      return;
    }

    const payload = {
      consultation: Number(this.selectedConsultation),
      lab_test: Number(this.selectedLabTest),
    };

    this.saving = true;

    this.http.post(`${this.apiUrl}/lab-orders/`, payload).subscribe({
        next: () => {
          this.successMessage = 'Lab order created successfully.';
          this.resetForm();
          this.saving = false;
          this.loadData();
        },
      error: (error) => {
        console.error('Error creating lab order:', error);

        if (error.error && typeof error.error === 'object') {
          const messages = Object.values(error.error).flat();
          this.errorMessage = messages.join(' ');
        } else {
          this.errorMessage = 'Unable to create lab order.';
        }

        this.saving = false;
      },
    });
  }

  viewOrder(id: number): void {
    this.errorMessage = '';

    this.http.get(`${this.apiUrl}/lab-orders/${id}/`).subscribe({
      next: (response: any) => {
        this.selectedOrder = this.addPatientDetails(response);
      },
      error: (error) => {
        console.error('Error loading lab order details:', error);
        this.errorMessage = 'Unable to load lab order details.';
      },
    });
  }

  reviewResult(order: any): void {
    if (!order.result || order.result.doctor_review_status === 'REVIEWED') {
      return;
    }

    this.reviewing = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.http
      .post(`${this.apiUrl}/lab-results/${order.id}/review/`, {})
      .subscribe({
        next: () => {
          this.successMessage = 'Lab result reviewed successfully.';

          this.reviewing = false;

          this.viewOrder(order.id);
          this.loadOrdersAfterReview();
        },
        error: (error) => {
          console.error('Error reviewing lab result:', error);

          this.errorMessage =
            error.error?.error || 'Unable to review lab result.';

          this.reviewing = false;
        },
      });
  }

  private loadOrdersAfterReview(): void {
    this.http.get(`${this.apiUrl}/lab-orders/`).subscribe({
      next: (response: any) => {
        this.labOrders = this.extractArray(response).map(
          (order: any) => this.addPatientDetails(order)
        );
      },
      error: (error) => {
        console.error('Error refreshing lab orders:', error);
      },
    });
  }

  closeModal(): void {
    this.selectedOrder = null;
  }

  resetForm(): void {
    this.selectedConsultation = '';
    this.selectedLabTest = '';
  }
}
