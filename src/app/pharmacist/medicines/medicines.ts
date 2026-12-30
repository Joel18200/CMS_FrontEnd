import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MedicinesService } from '../services/medicines';

@Component({
  selector: 'app-medicines',
  imports: [FormsModule],
  templateUrl: './medicines.html',
  styleUrl: './medicines.scss',
})
export class Medicines implements OnInit {

  medicines: any[] = [];
  categories: any[] = [];

  newMedicine: any = {
    name: '',
    category: '',
    strength: '',
    dosage_form: '',
    unit_of_measure: '',
    is_active: true
  };

  message = '';
  editingId: number | null = null;

  constructor(private medicinesService: MedicinesService) {}

  ngOnInit(): void {
    this.loadMedicines();
    this.loadCategories();
  }

  loadMedicines(): void {
    this.medicinesService.getMedicines().subscribe({
      next: (data) => {
        this.medicines = data.results ?? data;
      },
      error: (error) => console.error(error)
    });
  }

  loadCategories(): void {
    this.medicinesService.getCategories().subscribe({
      next: (data) => {
        this.categories = data.results ?? data;
      },
      error: (error) => console.error(error)
    });
  }

  addMedicine(): void {
    const medicineData = {
      ...this.newMedicine,
      category: Number(this.newMedicine.category)
    };

    this.medicinesService.addMedicine(medicineData).subscribe({
      next: () => {
        this.message = 'Medicine added successfully!';
        this.resetForm();
        this.loadMedicines();
      },
      error: (error) => {
        console.error(error);
        this.message = 'Could not add medicine. Please check the details.';
      }
    });
  }
  

  editMedicine(medicine: any): void {
    this.editingId = medicine.id;

    this.newMedicine = {
      name: medicine.name,
      category: medicine.category,
      strength: medicine.strength,
      dosage_form: medicine.dosage_form,
      unit_of_measure: medicine.unit_of_measure,
      is_active: medicine.is_active
    };
  }

  updateMedicine(): void {
    if (this.editingId === null) return;

    const medicineData = {
      ...this.newMedicine,
      category: Number(this.newMedicine.category)
    };

    this.medicinesService.updateMedicine(this.editingId, medicineData)
      .subscribe({
        next: () => {
          this.message = 'Medicine updated successfully!';
          this.editingId = null;
          this.resetForm();
          this.loadMedicines();
        },
        error: (error) => {
          console.error(error);
          this.message = 'Could not update medicine.';
        }
      });
  }

  deleteMedicine(id: number): void {
    if (!confirm('Are you sure you want to delete this medicine?')) return;

    this.medicinesService.deleteMedicine(id).subscribe({
      next: () => {
        this.message = 'Medicine deleted successfully!';
        this.loadMedicines();
      },
      error: (error) => {
        console.error(error);
        this.message = 'Could not delete medicine.';
      }
    });
  }

  resetForm(): void {
    this.newMedicine = {
      name: '',
      category: '',
      strength: '',
      dosage_form: '',
      unit_of_measure: '',
      is_active: true
    };
  }
}