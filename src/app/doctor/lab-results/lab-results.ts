
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';

import { Consultation as ConsultationService } from '../services/consultation';
import { Dashboard as DashboardService } from '../services/dashboard';

@Component({
  selector: 'app-lab-results',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './lab-results.html',
  styleUrl: './lab-results.scss',
})
export class LabResults implements OnInit {
  private apiUrl = 'http://127.0.0.1:8000/api/doctor';

  consultations: any[] = [];
  appointments: any[] = [];
  results: any[] = [];

  selectedResult: any = null;

  totalResults = 0;
  pendingReview = 0;
  reviewedResults = 0;

  loading = false;
  reviewing = false;

  errorMessage = '';
  successMessage = '';

  constructor(
    private http: HttpClient,
    private consultationService: ConsultationService,
    private dashboardService: DashboardService
  ) {}

  ngOnInit(): void {
    this.loadResults();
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

  loadResults(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      consultations: this.consultationService.getConsultations(),
      appointments: this.dashboardService.getTodayAppointments(),
      orders: this.http.get(`${this.apiUrl}/lab-orders/`),
    }).subscribe({
      next: (response) => {
        this.consultations = this.extractArray(response.consultations);
        this.appointments = this.extractArray(response.appointments);

        this.results = this.extractArray(response.orders)
          .filter((order: any) => order.result != null)
          .map((order: any) => this.formatResult(order));

        this.updateSummary();

        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading lab results:', error);

        this.errorMessage = 'Unable to load laboratory results.';
        this.loading = false;
      },
    });
  }

  private formatResult(order: any): any {
    const consultation = this.consultations.find(
      (item: any) => item.id === order.consultation
    );

    const appointment = this.appointments.find(
      (item: any) =>
        item.id === consultation?.appointment_id ||
        item.id === consultation?.appointment
    );

    return {
      ...order.result,
      lab_order_id: order.id,
      consultation_id: order.consultation,
      lab_test_name: order.lab_test_name,
      patient_name: appointment?.patient_name || 'Patient',
      patient_number: appointment?.patient_number || '-',
      diagnosis: consultation?.diagnosis || '-',
    };
  }

  private updateSummary(): void {
    this.totalResults = this.results.length;

    this.pendingReview = this.results.filter(
      (result: any) =>
        result.doctor_review_status !== 'REVIEWED'
    ).length;

    this.reviewedResults = this.results.filter(
      (result: any) =>
        result.doctor_review_status === 'REVIEWED'
    ).length;
  }

  viewResult(result: any): void {
    this.selectedResult = result;
  }

  closeModal(): void {
    this.selectedResult = null;
  }

  reviewResult(result: any): void {
    if (result.doctor_review_status === 'REVIEWED') {
      return;
    }

    this.reviewing = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.http
      .post(
        `${this.apiUrl}/lab-results/${result.lab_order_id}/review/`,
        {}
      )
      .subscribe({
        next: () => {
          this.successMessage =
            'Laboratory result reviewed successfully.';

          this.reviewing = false;
          this.selectedResult = null;

          this.loadResults();
        },

        error: (error) => {
          console.error('Error reviewing laboratory result:', error);

          this.errorMessage =
            error.error?.error ||
            'Unable to review laboratory result.';

          this.reviewing = false;
        },
      });
  }
}
