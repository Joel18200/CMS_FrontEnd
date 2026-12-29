
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LabTestService } from '../../core/services/lab-test';
import { LabTest } from '../../core/models/lab-test';

@Component({
  selector: 'app-lab-tests',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lab-tests.html',
  styleUrl: './lab-tests.scss',
})
export class LabTests implements OnInit {
  labTests: LabTest[] = [];
  filteredTests: LabTest[] = [];

  searchTerm = '';
  isLoading = false;
  errorMessage = '';

  showCreateForm = false;
  isCreating = false;
  successMessage = '';

  editingTestId: number | null = null;
  updatedPrice = '';
  isUpdatingPrice = false;

  newTest = {
    name: '',
    description: '',
    price: 0,
    turnaround_time_hours: 24,
    is_active: true,
  };

  constructor(private labTestService: LabTestService) {}

  ngOnInit(): void {
    this.loadLabTests();
  }

  loadLabTests(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.labTestService.getLabTests().subscribe({
      next: (tests) => {
        this.labTests = tests;
        this.searchTests();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading lab tests:', error);
        this.errorMessage = 'Unable to load lab tests. Please try again.';
        this.isLoading = false;
      },
    });
  }

  searchTests(): void {
    const term = this.searchTerm.trim().toLowerCase();

    this.filteredTests = this.labTests.filter((test) =>
      test.name.toLowerCase().includes(term) ||
      test.description?.toLowerCase().includes(term)
    );
  }

  toggleCreateForm(): void {
    this.showCreateForm = !this.showCreateForm;
    this.successMessage = '';
    this.errorMessage = '';
  }

  createLabTest(): void {
    if (
      !this.newTest.name.trim() ||
      !this.newTest.description.trim() ||
      this.newTest.price <= 0 ||
      this.newTest.turnaround_time_hours <= 0
    ) {
      this.errorMessage = 'Please enter valid details for all fields.';
      return;
    }

    this.isCreating = true;
    this.errorMessage = '';
    this.successMessage = '';

    const testData = {
      name: this.newTest.name.trim(),
      description: this.newTest.description.trim(),
      price: this.newTest.price.toFixed(2),
      turnaround_time_hours: this.newTest.turnaround_time_hours,
      is_active: this.newTest.is_active,
    };

    this.labTestService.createLabTest(testData).subscribe({
      next: () => {
        this.successMessage = 'Lab test created successfully!';

        this.newTest = {
          name: '',
          description: '',
          price: 0,
          turnaround_time_hours: 24,
          is_active: true,
        };

        this.showCreateForm = false;
        this.isCreating = false;
        this.loadLabTests();
      },
      error: (error) => {
        console.error('Error creating lab test:', error);
        this.errorMessage =
          error.error?.detail ||
          'Unable to create lab test. Please try again.';

        this.isCreating = false;
      },
    });
  }

  startEditingPrice(test: LabTest): void {
    this.editingTestId = test.id;
    this.updatedPrice = String(test.price);
    this.errorMessage = '';
    this.successMessage = '';
  }

  cancelEditingPrice(): void {
    this.editingTestId = null;
    this.updatedPrice = '';
  }


savePrice(test: LabTest): void {
  const price = Number(this.updatedPrice);

  if (
    this.updatedPrice === '' ||
    !Number.isFinite(price) ||
    price <= 0
  ) {
    this.errorMessage = 'Please enter a valid price greater than zero.';
    return;
  }

  this.isUpdatingPrice = true;
  this.errorMessage = '';
  this.successMessage = '';

  this.labTestService.updateLabTestPrice(
    test.id,
    price.toFixed(2)
  ).subscribe({
    next: () => {
      this.successMessage = `Price for ${test.name} updated successfully.`;
      this.editingTestId = null;
      this.updatedPrice = '';
      this.isUpdatingPrice = false;
      this.loadLabTests();
    },
    error: (error) => {
      console.error('Error updating lab test price:', error);
      this.errorMessage =
        error.error?.detail ||
        'Unable to update the price. Please try again.';
      this.isUpdatingPrice = false;
    },
  });
}

}
