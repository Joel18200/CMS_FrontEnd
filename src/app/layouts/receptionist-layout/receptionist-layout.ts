// 
import { Component } from '@angular/core';
import { Navbar } from '../../shared/navbar/navbar';
import {
  Sidebar,
  SidebarMenuItem
} from '../../shared/sidebar/sidebar';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-receptionist-layout',
  imports: [RouterOutlet, Navbar, Sidebar],
  templateUrl: './receptionist-layout.html',
  styleUrl: './receptionist-layout.scss',
})
export class ReceptionistLayout {

  receptionistMenu: SidebarMenuItem[] = [

    {
      name: 'Dashboard',
      icon: 'fa-dashboard',
      route: '/receptionist/dashboard'
    },

    {
      name: 'Appointments',
      icon: 'fa-calendar',
      route: '/receptionist/appointments'
    },

    {
      name: 'Patients',
      icon: 'fa-users',
      route: '/receptionist/patients'
    },

    {
      name: 'Billing',
      icon: 'fa-credit-card',
      route: '/receptionist/billing'
    },

    {
      name: 'Consultations',
      icon: 'fa-stethoscope',
      route: '/receptionist/consultations'
    }

  ];
}
