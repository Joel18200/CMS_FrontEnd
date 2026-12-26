import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Consultation as ConsultationService } from '../services/consultation';
import { Dashboard as DashboardService } from '../services/dashboard';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-consultations',
  imports: [CommonModule],
  templateUrl: './consultations.html',
  styleUrl: './consultations.scss',
})
export class Consultations implements OnInit {

  consultations: any[] = [];

  loading = true;
  error = false;

  constructor(
    private consultationService: ConsultationService,
    private dashboardService: DashboardService
  ) {}

  ngOnInit(): void {
    this.loadConsultations();
  }

  loadConsultations(): void {

    forkJoin({
      consultations: this.consultationService.getConsultations(),
      appointments: this.dashboardService.getTodayAppointments()
    }).subscribe({

      next: (data: any) => {

        const consultations = Array.isArray(data.consultations)
          ? data.consultations
          : data.consultations.results ?? [];

        const appointments = Array.isArray(data.appointments)
          ? data.appointments
          : data.appointments.results ?? [];

        this.consultations = consultations.map((consultation: any) => {

          const appointment = appointments.find(
            (a: any) => a.id === consultation.appointment_id
          );

          return {
            ...consultation,
            patient_name: appointment?.patient_name ?? '—',
            patient_number: appointment?.patient_number ?? '—',
            appointment_date: appointment?.appointment_date ?? null,
            appointment_time: appointment?.appointment_time ?? null
          };

        });

        console.log('Consultations with patient details:', this.consultations);

        this.loading = false;
      },

      error: (err) => {
        console.error('Consultations API error:', err);
        this.error = true;
        this.loading = false;
      }

    });
  }
  selectedConsultation: any = null;
detailsLoading = false;

viewDetails(consultation: any): void {
  this.selectedConsultation = null;
  this.detailsLoading = true;

  this.consultationService.getConsultationById(consultation.id).subscribe({
    next: (data: any) => {
      this.selectedConsultation = {
        ...consultation,
        ...data
      };

      this.detailsLoading = false;
    },
    error: (err) => {
      console.error('Consultation details error:', err);
      this.detailsLoading = false;
    }
  });
}

closeDetails(): void {
  this.selectedConsultation = null;
}

completeConsultation(): void {
  if (!this.selectedConsultation) return;

  const id = this.selectedConsultation.id;

  if (!confirm('Are you sure you want to complete this consultation?')) {
    return;
  }

  this.consultationService.completeConsultation(id).subscribe({
    next: () => {
      alert('Consultation completed successfully!');
      this.closeDetails();
      this.loadConsultations();
    },
    error: (err) => {
      console.error('Complete consultation error:', err);
      alert('Failed to complete consultation.');
    }
  });
}

}