import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SuppliersService } from '../services/suppliers';

@Component({
  selector: 'app-suppliers',
  imports: [FormsModule],
  templateUrl: './suppliers.html',
  styleUrl: './suppliers.scss',
})
export class Suppliers implements OnInit {

  suppliers: any[] = [];

  newSupplier: any = {
    name: '',
    phone_number: '',
    email: ''
  };

  editingId: number | null = null;
  message = '';

  constructor(private suppliersService: SuppliersService) {}

  ngOnInit(): void {
    this.loadSuppliers();
  }

  loadSuppliers(): void {
    this.suppliersService.getSuppliers().subscribe({
      next: (data) => {
        this.suppliers = data.results ?? data;
      },
      error: (error) => console.error(error)
    });
  }

  saveSupplier(): void {
    const data = {
      name: this.newSupplier.name.trim(),
      phone_number: this.newSupplier.phone_number.trim(),
      email: this.newSupplier.email.trim()
    };

    if (!data.name || !data.phone_number) return;

    const request = this.editingId !== null
      ? this.suppliersService.updateSupplier(this.editingId, data)
      : this.suppliersService.addSupplier(data);

    request.subscribe({
      next: () => {
        this.message = this.editingId !== null
          ? 'Supplier updated successfully!'
          : 'Supplier added successfully!';

        this.resetForm();
        this.loadSuppliers();
      },
      error: (error) => {
        console.error(error);
        this.message = 'Unable to save supplier.';
      }
    });
  }

  editSupplier(supplier: any): void {
    this.editingId = supplier.id;

    this.newSupplier = {
      name: supplier.name,
      phone_number: supplier.phone_number,
      email: supplier.email || ''
    };
  }

  deleteSupplier(id: number): void {
    if (!confirm('Are you sure you want to delete this supplier?')) return;

    this.suppliersService.deleteSupplier(id).subscribe({
      next: () => {
        this.message = 'Supplier deleted successfully!';
        this.loadSuppliers();
      },
      error: (error) => {
        console.error(error);
        this.message = 'Could not delete supplier. It may be linked to inventory batches.';
      }
    });
  }

  resetForm(): void {
    this.newSupplier = {
      name: '',
      phone_number: '',
      email: ''
    };

    this.editingId = null;
  }
}