
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Patient, PatientData } from '../../services/patient';

@Component({
  selector: 'app-patient-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './patient-details.html',
  styleUrl: './patient-details.scss'
})
export class PatientDetails implements OnInit {
  private route = inject(ActivatedRoute);
  private patientService = inject(Patient);

  patient: PatientData | null = null;
  loading = true;
  errorMessage = '';

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || isNaN(id)) {
      this.errorMessage = 'Invalid patient ID.';
      this.loading = false;
      return;
    }

    this.patientService.getPatient(id).subscribe({
      next: (response) => {
        this.patient = response;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load patient details.';
        this.loading = false;
      }
    });
  }
}
