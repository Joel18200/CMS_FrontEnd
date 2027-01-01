import { Component, OnInit } from '@angular/core';
import { Dashboard as DashboardService } from '../services/dashboard';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {

  medicines: any[] = [];
  categories: any[] = [];
  suppliers: any[] = [];
  inventoryBatches: any[] = [];
  stockMovements: any[] = [];
  payments: any[] = [];

  totalMedicines = 0;
  lowStock = 0;
  outOfStock = 0;
  pendingPayments = 0;

  constructor(private dashboardService: DashboardService) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.dashboardService.getMedicines().subscribe(data => {
      this.medicines = data.results ?? data;
      this.totalMedicines = this.medicines.filter(m => m.is_active).length;
      this.calculateStock();
    });

    this.dashboardService.getCategories().subscribe(data => {
      this.categories = data.results ?? data;
    });

    this.dashboardService.getSuppliers().subscribe(data => {
      this.suppliers = data.results ?? data;
    });

    this.dashboardService.getInventoryBatches().subscribe(data => {
      this.inventoryBatches = data.results ?? data;
      this.calculateStock();
    });

    this.dashboardService.getStockMovements().subscribe(data => {
      this.stockMovements = data.results ?? data;
      this.calculateStock();
    });

    this.dashboardService.getPayments().subscribe(data => {
      this.payments = data.results ?? data;
      this.pendingPayments = this.payments.filter(
        p => p.payment_status === 'PENDING'
      ).length;
    });
  }
  calculateStock(): void {
    const stockMap: { [key: number]: number } = {};

    this.inventoryBatches.forEach(batch => {
      const medicineId = typeof batch.medicine === 'object'
        ? batch.medicine.id
        : batch.medicine;

      const batchStock = this.stockMovements
        .filter(m => {
          const batchId = typeof m.inventory_batch === 'object'
            ? m.inventory_batch.id
            : m.inventory_batch;

          return batchId === batch.id;
        })
        .reduce((total, m) => total + m.quantity_change, 0);

      stockMap[medicineId] = (stockMap[medicineId] ?? 0) + batchStock;
    });

    const quantities = this.medicines
      .filter(m => m.is_active)
      .map(m => stockMap[m.id] ?? 0);

    this.outOfStock = quantities.filter(q => q <= 0).length;
    this.lowStock = quantities.filter(q => q > 0 && q <= 10).length;
  }


}