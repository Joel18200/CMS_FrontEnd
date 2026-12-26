
import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Dashboard as DashboardService } from '../services/dashboard';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {

  today = new Date();

  appointments: any[] = [];
  consultations: any[] = [];
  patients: any[] = [];

  appointmentsLoading = true;
  consultationsLoading = true;
  patientsLoading = true;

  appointmentsError = false;
  consultationsError = false;
  patientsError = false;

  constructor(private dashboardService: DashboardService) {}

  get stats() {
    return [
      {
        title: "Today's Appointments",
        value: this.appointmentsLoading
          ? '...'
          : this.appointments.length,
        icon: 'fa-calendar-check',
        color: 'blue',
        description: 'Scheduled for today'
      },
      {
        title: 'Total Patients',
        value: this.patientsLoading
          ? '...'
          : this.patientsError
            ? '—'
            : this.patients.length,
        icon: 'fa-users',
        color: 'purple',
        description: 'Patients previously consulted'
      },
      {
        title: 'Pending Consultations',
        value: this.consultationsLoading
          ? '...'
          : this.consultations.filter(
              c => c.status === 'IN_PROGRESS'
            ).length,
        icon: 'fa-clock',
        color: 'orange',
        description: 'Awaiting consultation'
      },
      {
        title: 'Completed Consultations',
        value: this.consultationsLoading
          ? '...'
          : this.consultations.filter(
              c => c.status === 'COMPLETED'
            ).length,
        icon: 'fa-check-circle',
        color: 'green',
        description: 'Completed consultations'
      }
    ];
  }

  quickActions = [
    {
      title: 'View Appointments',
      description: 'Manage your appointments',
      icon: 'fa-calendar',
      route: '/doctor/appointments'
    },
    {
      title: 'View Patients',
      description: 'Access patient records',
      icon: 'fa-users',
      route: '/doctor/patients'
    },
    {
      title: 'Consultations',
      description: 'Manage consultations',
      icon: 'fa-stethoscope',
      route: '/doctor/consultations'
    },
    {
      title: 'Prescriptions',
      description: 'Manage prescriptions',
      icon: 'fa-medkit',
      route: '/doctor/prescriptions'
    }
  ];

  ngOnInit(): void {
    this.loadAppointments();
    this.loadConsultations();
    this.loadPatients();
  }

  loadAppointments(): void {
    this.dashboardService.getTodayAppointments().subscribe({
      next: (data: any) => {
        this.appointments = Array.isArray(data)
          ? data
          : data.results ?? [];

        this.appointmentsLoading = false;
      },
      error: (error) => {
        console.error('Appointments API error:', error);
        this.appointmentsError = true;
        this.appointmentsLoading = false;
      }
    });
  }

  loadConsultations(): void {
    this.dashboardService.getConsultations().subscribe({
      next: (data: any) => {
        this.consultations = Array.isArray(data)
          ? data
          : data.results ?? [];

        this.consultationsLoading = false;
      },
      error: (error) => {
        console.error('Consultations API error:', error);
        this.consultationsError = true;
        this.consultationsLoading = false;
      }
    });
  }

  loadPatients(): void {
    this.dashboardService.getPatients().subscribe({
      next: (data: any) => {
        this.patients = Array.isArray(data)
          ? data
          : data.results ?? [];

        this.patientsLoading = false;
      },
      error: (error) => {
        console.error('Patients API error:', error);
        this.patientsError = true;
        this.patientsLoading = false;
      }
    });
  }
}
