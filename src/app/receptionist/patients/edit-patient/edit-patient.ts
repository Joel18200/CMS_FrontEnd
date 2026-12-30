import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Patient, PatientData, PatientCreateData } from '../../services/patient';

@Component({
  selector: 'app-edit-patient',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit-patient.html',
  styleUrl: './edit-patient.scss'
})
export class EditPatient implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private patientService = inject(Patient);
  private toastr = inject(ToastrService);

  patientId = 0;
  loading = true;
  saving = false;

  patientForm = this.fb.group({
    first_name: ['', Validators.required],
    last_name: [''],
    date_of_birth: ['', Validators.required],
    gender: ['', Validators.required],
    phone_number: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
    email: ['', Validators.email],
    address: ['']
  });

  ngOnInit() {
    this.patientId = Number(this.route.snapshot.paramMap.get('id'));

    if (!this.patientId || isNaN(this.patientId)) {
      this.loading = false;
      this.toastr.error('Invalid patient ID.');
      return;
    }

    this.patientService.getPatient(this.patientId).subscribe({
      next: (patient: PatientData) => {
        this.patientForm.patchValue({
          first_name: patient.first_name,
          last_name: patient.last_name,
          date_of_birth: patient.date_of_birth,
          gender: patient.gender,
          phone_number: patient.phone_number,
          email: patient.email,
          address: patient.address
        });
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toastr.error('Unable to load patient details.');
      }
    });
  }

  updatePatient() {
    if (this.patientForm.invalid) {
      this.patientForm.markAllAsTouched();
      return;
    }

    this.saving = true;
    const patientData = this.patientForm.getRawValue() as PatientCreateData;

    this.patientService.updatePatient(this.patientId, patientData).subscribe({
      next: () => {
        this.saving = false;
        this.toastr.success('Patient updated successfully.');
        this.router.navigate(['/receptionist/patients']);
      },
      error: (error) => {
        this.saving = false;
        const message =
          error.error?.detail ||
          error.error?.phone_number?.[0] ||
          'Unable to update patient. Please check the details.';
        this.toastr.error(message, 'Update Failed');
      }
    });
  }

  cancel() {
    this.router.navigate(['/receptionist/patients']);
  }
}