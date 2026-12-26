import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Dashboard as DashboardService } from '../services/dashboard';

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

  searchName = '';
  searchDate = '';
  selectedStatus = 'ALL';

  statusOptions = [
    { label: 'All Statuses', value: 'ALL' },
    { label: 'Booked', value: 'BOOKED' },
    { label: 'Payment Pending', value: 'PAYMENT_PENDING' },
    { label: 'Checked In', value: 'CHECKED_IN' },
    { label: 'Completed', value: 'COMPLETED' },
    { label: 'Cancelled', value: 'CANCELLED' }
  ];

  constructor(private dashboardService: DashboardService) {}

  ngOnInit(): void {
    this.loadAppointments();
  }

  // Load appointments from API
  loadAppointments(): void {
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

  // Search and filter appointments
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

  // Reset all filters
  resetSearch(): void {
    this.searchName = '';
    this.searchDate = '';
    this.selectedStatus = 'ALL';

    this.appointments = [...this.allAppointments];
  }

}