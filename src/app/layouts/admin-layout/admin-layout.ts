
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Sidebar, SidebarMenuItem } from '../../shared/sidebar/sidebar';
import { Navbar } from '../../shared/navbar/navbar';

@Component({
  selector: 'app-admin-layout',
  imports: [Sidebar, Navbar, RouterOutlet],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
})
export class AdminLayout {

  adminMenu: SidebarMenuItem[] = [
    {
      name: 'Dashboard',
      icon: 'fa-dashboard',
      route: '/admin/dashboard'
    },
    {
      name: 'Staff Management',
      icon: 'fa-users',
      route: '/admin/staff'
    },
    {
      name: 'Audit Logs',
      icon: 'fa-history',
      route: '/admin/audit-logs'
    }
  ];

}
