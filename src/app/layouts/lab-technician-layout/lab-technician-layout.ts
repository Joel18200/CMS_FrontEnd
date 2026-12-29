
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar, SidebarMenuItem } from '../../shared/sidebar/sidebar';
import { Navbar } from '../../shared/navbar/navbar';

@Component({
  selector: 'app-lab-technician-layout',
  imports: [Sidebar, RouterOutlet, Navbar],
  templateUrl: './lab-technician-layout.html',
  styleUrl: './lab-technician-layout.scss',
})
export class LabTechnicianLayout {

  labTechnicianMenu: SidebarMenuItem[] = [
    {
      name: 'Dashboard',
      icon: 'fa-dashboard',
      route: '/lab-technician/dashboard'
    },
    {
      name: 'Test Orders',
      icon: 'fa-clipboard-list',
      route: '/lab-technician/test-orders'
    },
    {
      name: 'Lab Tests',
      icon: 'fa-flask',
      route: '/lab-technician/lab-tests'
    },
    {
      name: 'Test Results',
      icon: 'fa-file-text',
      route: '/lab-technician/test-results'
    }
  ];

}
