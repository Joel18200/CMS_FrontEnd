import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { PrescriptionsService } from '../services/prescriptions';

@Component({
  selector: 'app-prescriptions',
  imports: [FormsModule, DatePipe],
  templateUrl: './prescriptions.html',
  styleUrl: './prescriptions.scss',
})
export class Prescriptions implements OnInit {

  prescriptions: any[] = [];
  filteredPrescriptions: any[] = [];

  searchText = '';
  selectedPrescription: any = null;

  message = '';
  dispenseResult: any = null;
  loading = false;

  constructor(private service: PrescriptionsService) {}

  ngOnInit(): void {
    this.loadPrescriptions();
  }

  loadPrescriptions(): void {
    this.service.getPrescriptions().subscribe({
      next: data => {
        this.prescriptions = data.results ?? data;
        this.filterPrescriptions();
      },
      error: error => console.error(error)
    });
  }

  filterPrescriptions(): void {
    const search = this.searchText.toLowerCase().trim();

    this.filteredPrescriptions = this.prescriptions.filter(p =>
      String(p.patient_name).toLowerCase().includes(search) ||
      String(p.patient_number).toLowerCase().includes(search) ||
      String(p.id).includes(search)
    );
  }

  viewPrescription(prescription: any): void {
    this.selectedPrescription = prescription;
    this.message = '';
    this.dispenseResult = null;
  }

  closeDetails(): void {
    this.selectedPrescription = null;
    this.message = '';
    this.dispenseResult = null;
  }

  dispensePrescription(): void {
    const prescription = this.selectedPrescription;

    if (!prescription || prescription.status !== 'ACTIVE') return;

    if (!confirm('Are you sure you want to dispense this prescription?')) {
      return;
    }

    this.loading = true;
    this.message = '';
    this.dispenseResult = null;

    this.service.dispensePrescription(prescription.id).subscribe({
      next: data => {
        this.loading = false;
        this.message = data.message;
        this.dispenseResult = data;

        this.loadPrescriptions();

        if (data.prescription_status) {
          this.selectedPrescription.status = data.prescription_status;
        }
      },
      error: error => {
        this.loading = false;
        this.message = error.error?.error || 'Unable to dispense prescription.';

        this.dispenseResult = error.error?.shortages
          ? error.error
          : null;
      }
    });
  }
}