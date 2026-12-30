
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';

import { Consultation as ConsultationService } from '../services/consultation';
import { Dashboard as DashboardService } from '../services/dashboard';

@Component({
  selector: 'app-clinical-notes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './clinical-notes.html',
  styleUrl: './clinical-notes.scss',
})
export class ClinicalNotes implements OnInit {

  private apiUrl = 'http://127.0.0.1:8000/api/doctor';

  notes: any[] = [];
  consultations: any[] = [];

  loading = true;
  error = false;
  saving = false;

  showForm = false;
  selectedNote: any = null;

  noteForm = {
    consultation: '',
    note: ''
  };

  constructor(
    private http: HttpClient,
    private consultationService: ConsultationService,
    private dashboardService: DashboardService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  // Only ongoing consultations can receive new clinical notes
  get inProgressConsultations(): any[] {
    return this.consultations.filter(
      c => c.status === 'IN_PROGRESS'
    );
  }

  getResults(data: any): any[] {
    return Array.isArray(data) ? data : data.results ?? [];
  }

  loadData(): void {
    this.loading = true;
    this.error = false;

    forkJoin({
      notes: this.http.get<any>(`${this.apiUrl}/notes/`),
      consultations: this.consultationService.getConsultations(),
      appointments: this.dashboardService.getTodayAppointments()
    }).subscribe({
      next: (data) => {

        const notes = this.getResults(data.notes);
        const consultations = this.getResults(data.consultations);
        const appointments = this.getResults(data.appointments);

        this.consultations = consultations;

        this.notes = notes.map((note: any) => {

          const consultation = consultations.find(
            (c: any) => c.id === note.consultation
          );

          const appointment = appointments.find(
            (a: any) => a.id === consultation?.appointment_id
          );

          return {
            ...note,
            patient_name: appointment?.patient_name ?? '—',
            patient_number: appointment?.patient_number ?? '—',
            diagnosis: consultation?.diagnosis ?? '—',
            consultation_status: consultation?.status ?? '—'
          };
        });

        this.loading = false;
      },

      error: (err) => {
        console.error('Clinical Notes loading error:', err);
        this.error = true;
        this.loading = false;
      }
    });
  }

  createNote(): void {

    if (!this.noteForm.consultation || !this.noteForm.note.trim()) {
      alert('Please select a consultation and enter a clinical note.');
      return;
    }

    const consultation = this.consultations.find(
      c => c.id === Number(this.noteForm.consultation)
    );

    if (!consultation || consultation.status !== 'IN_PROGRESS') {
      alert('Clinical notes can only be added to ongoing consultations.');
      return;
    }

    this.saving = true;

    this.http.post(
      `${this.apiUrl}/notes/`,
      {
        consultation: Number(this.noteForm.consultation),
        note: this.noteForm.note.trim()
      }
    ).subscribe({
      next: () => {
        alert('Clinical note saved successfully!');

        this.resetForm();
        this.loadData();
      },

      error: (err) => {
        console.error('Clinical Note creation error:', err);

        const message =
          err.error?.consultation ||
          'Unable to save clinical note.';

        alert(message);
        this.saving = false;
      }
    });
  }

  viewNote(note: any): void {
    this.http.get<any>(
      `${this.apiUrl}/notes/${note.id}/`
    ).subscribe({
      next: (data) => {
        this.selectedNote = {
          ...note,
          ...data
        };
      },
      error: (err) => {
        console.error('Clinical Note details error:', err);
        alert('Unable to load clinical note details.');
      }
    });
  }

  closeDetails(): void {
    this.selectedNote = null;
  }

  resetForm(): void {
    this.showForm = false;
    this.saving = false;

    this.noteForm = {
      consultation: '',
      note: ''
    };
  }
}
