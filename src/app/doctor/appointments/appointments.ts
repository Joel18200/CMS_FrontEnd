
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Dashboard as DashboardService } from '../services/dashboard';
import { Consultation as ConsultationService } from '../services/consultation';

@Component({
  selector: 'app-appointments',
  imports: [CommonModule, FormsModule],
  templateUrl: './appointments.html',
  styleUrl: './appointments.scss',
})
export class Appointments implements OnInit {

  appointments: any[] = [];
  allAppointments: any[] = [];

  loading = true;
  error = false;
  startingConsultationId: number | null = null;

  searchName = '';
  searchDate = '';
  selectedStatus = 'ALL';

  statusOptions = [
    { label: 'All Statuses', value: 'ALL' },
    { label: 'Booked', value: 'BOOKED' },
    { label: 'Payment Pending', value: 'PAYMENT_PENDING' },
    { label: 'Checked In', value: 'CHECKED_IN' },
    { label: 'In Consultation', value: 'IN_CONSULTATION' },
    { label: 'Completed', value: 'COMPLETED' },
    { label: 'Cancelled', value: 'CANCELLED' }
  ];

  constructor(
    private dashboardService: DashboardService,
    private consultationService: ConsultationService
  ) {}

  ngOnInit(): void {
    this.loadAppointments();
  }

  loadAppointments(): void {
    this.loading = true;

    this.dashboardService.getTodayAppointments().subscribe({
      next: (data: any) => {
        const results = Array.isArray(data)
          ? data
          : data.results ?? [];

        this.allAppointments = results;
        this.appointments = [...results];

        this.loading = false;
      },
      error: (err) => {
        console.error('Appointments API error:', err);
        this.error = true;
        this.loading = false;
      }
    });
  }

  startConsultation(appointment: any): void {

    if (appointment.status !== 'CHECKED_IN') {
      return;
    }

    if (!confirm(
      `Start consultation for ${appointment.patient_name}?`
    )) {
      return;
    }

    this.startingConsultationId = appointment.id;

    this.consultationService
      .startConsultation(appointment.id)
      .subscribe({

        next: () => {
          alert('Consultation started successfully!');
          this.startingConsultationId = null;
          this.loadAppointments();
        },

        error: (err) => {
          console.error('Start consultation error:', err);

          this.startingConsultationId = null;

          const message =
            err.error?.appointment ||
            err.error?.detail ||
            'Unable to start consultation. Please try again.';

          alert(message);
        }

      });
  }

  searchAppointments(): void {
    const name = this.searchName.trim().toLowerCase();

    this.appointments = this.allAppointments.filter(appointment => {

      const matchesName = !name ||
        appointment.patient_name?.toLowerCase().includes(name);

      const matchesDate = !this.searchDate ||
        appointment.appointment_date === this.searchDate;

      const matchesStatus = this.selectedStatus === 'ALL' ||
        appointment.status === this.selectedStatus;

      return matchesName && matchesDate && matchesStatus;
    });
  }

  resetSearch(): void {
    this.searchName = '';
    this.searchDate = '';
    this.selectedStatus = 'ALL';

    this.appointments = [...this.allAppointments];
  }

}
