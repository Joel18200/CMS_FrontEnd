import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InventoryService } from '../services/inventory';

@Component({
  selector: 'app-inventory',
  imports: [FormsModule],
  templateUrl: './inventory.html',
  styleUrl: './inventory.scss',
})
export class Inventory implements OnInit {

  batches: any[] = [];
  medicines: any[] = [];
  suppliers: any[] = [];

  newStock: any = {
    medicine_id: '',
    supplier_id: '',
    batch_number: '',
    expiry_date: '',
    quantity: 1,
    purchase_price_per_unit: '',
    selling_price_per_unit: '',
    mrp_per_unit: ''
  };

  message = '';

  constructor(private inventoryService: InventoryService) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.inventoryService.getMedicines().subscribe({
      next: data => this.medicines = data.results ?? data,
      error: error => console.error(error)
    });

    this.inventoryService.getSuppliers().subscribe({
      next: data => this.suppliers = data.results ?? data,
      error: error => console.error(error)
    });

    this.loadBatches();
  }

  loadBatches(): void {
    this.inventoryService.getBatches().subscribe({
      next: data => {
        this.batches = data.results ?? data;

        this.inventoryService.getStockMovements().subscribe({
          next: movements => {
            const movementList = movements.results ?? movements;

            this.batches = this.batches.map(batch => ({
              ...batch,
              available_quantity: movementList
                .filter((movement: any) =>
                  Number(movement.inventory_batch) === Number(batch.id)
                )
                .reduce((total: number, movement: any) =>
                  total + Number(movement.quantity_change), 0)
            }));
          },
          error: error => console.error(error)
        });
      },
      error: error => console.error(error)
    });
  }

  receiveStock(): void {
    const data = {
      ...this.newStock,
      medicine_id: Number(this.newStock.medicine_id),
      supplier_id: Number(this.newStock.supplier_id),
      quantity: Number(this.newStock.quantity),
      purchase_price_per_unit: Number(this.newStock.purchase_price_per_unit),
      selling_price_per_unit: Number(this.newStock.selling_price_per_unit),
      mrp_per_unit: Number(this.newStock.mrp_per_unit)
    };

    this.inventoryService.receiveStock(data).subscribe({
      next: () => {
        this.message = 'Stock received successfully!';

        this.resetForm();
        this.loadBatches();
      },
      error: error => {
        console.error(error);
        this.message = error.error?.error ||
          'Unable to receive stock. Check the entered details.';
      }
    });
  }

  resetForm(): void {
    this.newStock = {
      medicine_id: '',
      supplier_id: '',
      batch_number: '',
      expiry_date: '',
      quantity: 1,
      purchase_price_per_unit: '',
      selling_price_per_unit: '',
      mrp_per_unit: ''
    };
  }
}