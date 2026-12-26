
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-patients',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './patients.html',
  styleUrl: './patients.scss',
})
export class Patients implements OnInit {
  private apiUrl = 'http://localhost:8000/api/doctor';

  patients: any[] = [];
  filteredPatients: any[] = [];
  selectedPatient: any = null;

  searchText = '';

  loadingPatients = false;
  loadingHistory = false;

  errorMessage = '';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadPatients();
  }

  private extractArray(response: any): any[] {
    if (Array.isArray(response)) {
      return response;
    }

    if (Array.isArray(response?.results)) {
      return response.results;
    }

    return [];
  }

  loadPatients(): void {
    this.loadingPatients = true;
    this.errorMessage = '';

    this.http.get(`${this.apiUrl}/patients/`).subscribe({
      next: (response: any) => {
        this.patients = this.extractArray(response);
        this.filteredPatients = [...this.patients];
        this.loadingPatients = false;
      },
      error: (error) => {
        console.error('Error loading patients:', error);
        this.errorMessage = 'Unable to load patients.';
        this.loadingPatients = false;
      },
    });
  }

  searchPatients(): void {
    const search = this.searchText.trim().toLowerCase();

    if (!search) {
      this.filteredPatients = [...this.patients];
      return;
    }

    this.filteredPatients = this.patients.filter((patient: any) => {
      const fullName =
        `${patient.first_name || ''} ${patient.last_name || ''}`.toLowerCase();

      return (
        fullName.includes(search) ||
        String(patient.patient_number || '').toLowerCase().includes(search) ||
        String(patient.phone_number || '').toLowerCase().includes(search)
      );
    });
  }

  openPatientHistory(patient: any): void {
    this.selectedPatient = null;
    this.loadingHistory = true;
    this.errorMessage = '';

    this.http
      .get(`${this.apiUrl}/patients/${patient.id}/history/`)
      .subscribe({
        next: (response: any) => {
          this.selectedPatient = response;
          this.loadingHistory = false;
        },
        error: (error) => {
          console.error('Error loading patient history:', error);
          this.errorMessage = 'Unable to load patient medical history.';
          this.loadingHistory = false;
        },
      });
  }

  closePatientHistory(): void {
    this.selectedPatient = null;
  }

  getFullName(patient: any): string {
    return `${patient?.first_name || ''} ${patient?.last_name || ''}`.trim();
  }

  getTotalVisits(patient: any): number {
    return patient?.visit_count || 0;
  }

  getHistoryAppointments(): any[] {
    return this.selectedPatient?.appointments || [];
  }

  getTotalPrescriptions(): number {
    return this.getHistoryAppointments().reduce(
      (total: number, appointment: any) =>
        total + (appointment.consultation?.prescriptions?.length || 0),
      0
    );
  }

  getTotalLabOrders(): number {
    return this.getHistoryAppointments().reduce(
      (total: number, appointment: any) =>
        total + (appointment.consultation?.lab_orders?.length || 0),
      0
    );
  }

  getTotalNotes(): number {
    return this.getHistoryAppointments().reduce(
      (total: number, appointment: any) =>
        total + (appointment.consultation?.clinical_notes?.length || 0),
      0
    );
  }
}
