
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Consultation as ConsultationService } from '../services/consultation';
import { Dashboard as DashboardService } from '../services/dashboard';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-prescriptions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './prescriptions.html',
  styleUrl: './prescriptions.scss',
})
export class Prescriptions implements OnInit {

  private apiUrl = 'http://127.0.0.1:8000/api';

  prescriptions: any[] = [];
  consultations: any[] = [];
  medicines: any[] = [];

  loading = true;
  error = false;

  showForm = false;
  saving = false;

  prescriptionForm: any = {
    consultation: '',
    instructions: ''
  };

  medicineForm: any = {
    medicine: '',
    dosage: '',
    frequency: '',
    duration_days: 1,
    quantity: 1,
    instructions: ''
  };

  selectedMedicines: any[] = [];

  constructor(
    private http: HttpClient,
    private consultationService: ConsultationService,
    private dashboardService: DashboardService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    forkJoin({
      prescriptions: this.http.get<any>(`${this.apiUrl}/doctor/prescriptions/`),
      consultations: this.consultationService.getConsultations(),
      medicines: this.http.get<any>(`${this.apiUrl}/doctor/medicines/`)
    }).subscribe({
      next: (data) => {
        this.prescriptions = this.getResults(data.prescriptions);
        this.consultations = this.getResults(data.consultations);
        this.medicines = this.getResults(data.medicines);
        this.loading = false;
      },
      error: (err) => {
        console.error('Prescription loading error:', err);
        this.error = true;
        this.loading = false;
      }
    });
  }

  getResults(data: any): any[] {
    return Array.isArray(data) ? data : data.results ?? [];
  }

  addMedicine(): void {
    if (
      !this.medicineForm.medicine ||
      !this.medicineForm.dosage ||
      !this.medicineForm.frequency ||
      !this.medicineForm.duration_days ||
      !this.medicineForm.quantity
    ) {
      alert('Please fill all required medicine fields.');
      return;
    }

    this.selectedMedicines.push({ ...this.medicineForm });

    this.medicineForm = {
      medicine: '',
      dosage: '',
      frequency: '',
      duration_days: 1,
      quantity: 1,
      instructions: ''
    };
  }

  removeMedicine(index: number): void {
    this.selectedMedicines.splice(index, 1);
  }

  createPrescription(): void {
    if (!this.prescriptionForm.consultation || this.selectedMedicines.length === 0) {
      alert('Select a consultation and add at least one medicine.');
      return;
    }

    this.saving = true;

    this.http.post<any>(
      `${this.apiUrl}/doctor/prescriptions/`,
      this.prescriptionForm
    ).subscribe({
      next: (prescription) => {
        const requests = this.selectedMedicines.map(item =>
          this.http.post(
            `${this.apiUrl}/doctor/prescription-items/`,
            {
              ...item,
              prescription: prescription.id
            }
          )
        );

        forkJoin(requests).subscribe({
          next: () => {
            alert('Prescription created successfully!');
            this.resetForm();
            this.loadData();
          },
          error: (err) => {
            console.error('Medicine saving error:', err);
            alert('Prescription created, but some medicine items could not be saved.');
            this.saving = false;
          }
        });
      },
      error: (err) => {
        console.error('Prescription creation error:', err);
        alert('Unable to create prescription.');
        this.saving = false;
      }
    });
  }

  resetForm(): void {
    this.showForm = false;
    this.saving = false;
    this.prescriptionForm = {
      consultation: '',
      instructions: ''
    };
    this.selectedMedicines = [];
  }
}
