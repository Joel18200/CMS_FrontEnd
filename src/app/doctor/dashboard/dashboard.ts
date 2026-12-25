import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink,CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {

  today = new Date();

  stats = [
    {
      title: "Today's Appointments",
      value: '—',
      icon: 'fa-calendar-check',
      color: 'blue',
      description: 'Scheduled for today'
    },
    {
      title: 'Total Patients',
      value: '—',
      icon: 'fa-users',
      color: 'purple',
      description: 'Registered patients'
    },
    {
      title: 'Pending Consultations',
      value: '—',
      icon: 'fa-clock',
      color: 'orange',
      description: 'Awaiting consultation'
    },
    {
      title: 'Completed Consultations',
      value: '—',
      icon: 'fa-check-circle',
      color: 'green',
      description: 'Completed consultations'
    }
  ];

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
      icon: 'fa-file-medical',
      route: '/doctor/prescriptions'
    }
  ];

}
