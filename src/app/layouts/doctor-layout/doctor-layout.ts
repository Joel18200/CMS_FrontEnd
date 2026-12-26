
import { Component } from '@angular/core';
import { Sidebar, SidebarMenuItem } from '../../shared/sidebar/sidebar';
import { RouterOutlet } from '@angular/router';
import { Navbar } from '../../shared/navbar/navbar';

@Component({
  selector: 'app-doctor-layout',
  imports: [Sidebar, RouterOutlet, Navbar],
  templateUrl: './doctor-layout.html',
  styleUrl: './doctor-layout.scss',
})
export class DoctorLayout {
  doctorMenu: SidebarMenuItem[] = [
    { name: 'Dashboard', icon: 'fa-dashboard', route: '/doctor/dashboard' },
    { name: 'Appointments', icon: 'fa-calendar', route: '/doctor/appointments' },
    { name: 'Patients', icon: 'fa-users', route: '/doctor/patients' },
    { name: 'Consultations', icon: 'fa-stethoscope', route: '/doctor/consultations' },
    { name: 'Clinical Notes', icon: 'fa-file-text', route: '/doctor/clinical-notes' },
    { name: 'Prescriptions', icon: 'fa-medkit', route: '/doctor/prescriptions' },
    { name: 'Lab Orders', icon: 'fa-flask', route: '/doctor/lab-orders' },
    { name: 'Lab Results', icon: 'fa-file-medical', route: '/doctor/lab-results' },
    { name: 'Surgery Advice', icon: 'fa-heartbeat', route: '/doctor/surgery-advice' }
  ];
}
