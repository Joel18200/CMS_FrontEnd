
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';

import { Consultation as ConsultationService } from '../services/consultation';
import { Dashboard as DashboardService } from '../services/dashboard';

@Component({
  selector: 'app-surgery-advice',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './surgery-advice.html',
  styleUrl: './surgery-advice.scss',
})
export class SurgeryAdvice implements OnInit {
  private apiUrl = 'http://127.0.0.1:8000/api/doctor';

  consultations: any[] = [];
  appointments: any[] = [];
  surgeryAdvices: any[] = [];

  selectedConsultation = '';
  procedureName = '';
  urgency = 'ROUTINE';
  suggestedDate = '';

  selectedAdvice: any = null;

  loading = false;
  saving = false;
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
      advices: this.http.get(`${this.apiUrl}/surgery-advice/`),
    }).subscribe({
      next: (response) => {
        this.consultations = this.extractArray(response.consultations);
        this.appointments = this.extractArray(response.appointments);
        this.surgeryAdvices = this.extractArray(response.advices).map(
          (advice: any) => this.addPatientDetails(advice)
        );

        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading surgery advice data:', error);
        this.errorMessage = 'Unable to load surgery advice data.';
        this.loading = false;
      },
    });
  }

  private addPatientDetails(advice: any): any {
    const consultation = this.consultations.find(
      (item: any) => item.id === advice.consultation
    );

    const appointment = this.appointments.find(
      (item: any) =>
        item.id === consultation?.appointment_id ||
        item.id === consultation?.appointment
    );

    return {
      ...advice,
      patient_name: appointment?.patient_name || 'Patient',
      patient_number: appointment?.patient_number || '-',
      diagnosis: consultation?.diagnosis || '-',
    };
  }

  saveAdvice(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.selectedConsultation || !this.procedureName.trim()) {
      this.errorMessage =
        'Please select a consultation and enter the procedure name.';
      return;
    }

    const payload: any = {
      consultation: Number(this.selectedConsultation),
      procedure_name: this.procedureName.trim(),
      urgency: this.urgency,
      suggested_date: this.suggestedDate || null,
    };

    this.saving = true;

    this.http.post(`${this.apiUrl}/surgery-advice/`, payload).subscribe({
      next: (response: any) => {
        this.successMessage = 'Surgery advice added successfully.';

        this.surgeryAdvices.unshift(
          this.addPatientDetails(response)
        );

        this.resetForm();
        this.saving = false;
      },
      error: (error) => {
        console.error('Error saving surgery advice:', error);

        if (error.error && typeof error.error === 'object') {
          const messages = Object.values(error.error).flat();
          this.errorMessage = messages.join(' ');
        } else {
          this.errorMessage = 'Unable to save surgery advice.';
        }

        this.saving = false;
      },
    });
  }

  viewAdvice(id: number): void {
    this.errorMessage = '';

    this.http
      .get(`${this.apiUrl}/surgery-advice/${id}/`)
      .subscribe({
        next: (response: any) => {
          this.selectedAdvice = this.addPatientDetails(response);
        },
        error: (error) => {
          console.error('Error loading surgery advice details:', error);
          this.errorMessage = 'Unable to load advice details.';
        },
      });
  }

  closeModal(): void {
    this.selectedAdvice = null;
  }

  resetForm(): void {
    this.selectedConsultation = '';
    this.procedureName = '';
    this.urgency = 'ROUTINE';
    this.suggestedDate = '';
  }
}
