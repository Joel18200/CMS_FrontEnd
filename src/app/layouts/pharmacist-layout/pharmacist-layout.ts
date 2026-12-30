import { Component } from '@angular/core';
import { Sidebar, SidebarMenuItem } from '../../shared/sidebar/sidebar';
import { RouterOutlet } from '@angular/router';
import { Navbar } from '../../shared/navbar/navbar';

@Component({
  selector: 'app-pharmacist-layout',
  imports: [Sidebar, RouterOutlet, Navbar],
  templateUrl: './pharmacist-layout.html',
  styleUrl: './pharmacist-layout.scss',
})

export class PharmacistLayout {

  pharmacistMenu: SidebarMenuItem[] = [
    { name: 'Dashboard', icon: 'fa-dashboard', route: '/pharmacist/dashboard' },
    { name: 'Medicines', icon: 'fa-medkit', route: '/pharmacist/medicines' },
    { name: 'Categories', icon: 'fa-list', route: '/pharmacist/categories' },
    { name: 'Suppliers', icon: 'fa-truck', route: '/pharmacist/suppliers' },
    { name: 'Inventory', icon: 'fa-archive', route: '/pharmacist/inventory' },
    { name: 'Stock Movements', icon: 'fa-exchange', route: '/pharmacist/stock-movements' },
    { name: 'Prescriptions', icon: 'fa-file-text', route: '/pharmacist/prescriptions' },
    { name: 'Medicine Billing', icon: 'fa-money', route: '/pharmacist/medicine-billing' },
    { name: 'Medicine Payments', icon: 'fa-money', route: '/pharmacist/medicine-payments' }
  ];

}
