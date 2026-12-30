import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

import {
  Patient,
  PatientCreateData,
  PatientData
} from '../../services/patient';

type PatientField = keyof PatientCreateData;

const PATIENT_FIELDS: PatientField[] = [
  'first_name',
  'last_name',
  'date_of_birth',
  'gender',
  'phone_number',
  'email',
  'address'
];

// Get today's date in local YYYY-MM-DD format
function localToday(): string {

  const today = new Date();

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');

}

// First name validation based on Django model
function validFirstName(
  control: AbstractControl
): ValidationErrors | null {

  const name = String(control.value ?? '').trim();

  if (!name) {
    return { required: true };
  }

  return /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/.test(name)
    ? null
    : { nameFormat: true };

}

// Date of birth validation
function validDateOfBirth(
  control: AbstractControl
): ValidationErrors | null {

  const value = String(control.value ?? '');

  if (!value) {
    return null;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { invalidDate: true };
  }

  const parsed = new Date(value + 'T00:00:00Z');

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value ||
    value.startsWith('0000-')
  ) {
    return { invalidDate: true };
  }

  return value > localToday()
    ? { futureDate: true }
    : null;

}

@Component({
  selector: 'app-add-patient',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-patient.html',
  styleUrl: './add-patient.scss'
})
export class AddPatient {

  private fb = inject(FormBuilder);
  private patientService = inject(Patient);
  private router = inject(Router);
  private toastr = inject(ToastrService);
  private destroyRef = inject(DestroyRef);

  get today(): string {
    return localToday();
  }

  loading = false;
  lookupLoading = false;
  lookupComplete = false;

  lookupError = '';
  errorMessage = '';

  matchingPatients: PatientData[] = [];

  registeredPatient: PatientData | null = null;

  serverErrors: Partial<Record<PatientField, string>> = {};

  private lookupVersion = 0;

  // =====================================
  // PATIENT REGISTRATION FORM
  // =====================================

  patientForm = this.fb.nonNullable.group({

    first_name: ['', [
      validFirstName,
      Validators.maxLength(100)
    ]],

    last_name: ['', Validators.maxLength(100)],

    date_of_birth: ['', [
      Validators.required,
      validDateOfBirth
    ]],

    gender: ['', [
      Validators.required,
      Validators.pattern(/^(Male|Female|Other)$/)
    ]],

    phone_number: ['', [
      Validators.required,
      Validators.pattern(/^[0-9]{10}$/)
    ]],

    email: ['', [
      Validators.email,
      Validators.maxLength(254)
    ]],

    address: ['']

  });

  constructor() {

    // Clear server errors when the user corrects a field
    for (const field of PATIENT_FIELDS) {

      this.patientForm.controls[field].valueChanges
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {

          delete this.serverErrors[field];

          this.errorMessage = '';

        });

    }

    // Reset previous search results when phone number changes
    this.patientForm.controls.phone_number.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {

        this.lookupVersion++;

        this.lookupLoading = false;
        this.lookupComplete = false;
        this.lookupError = '';

        this.matchingPatients = [];

      });

  }

  // =====================================
  // FIELD ERROR MESSAGES
  // =====================================

  fieldError(field: PatientField): string {

    const serverError = this.serverErrors[field];

    if (serverError) {
      return serverError;
    }

    const control = this.patientForm.controls[field];

    if (!control.touched || !control.errors) {
      return '';
    }

    const errors = control.errors;

    if (errors['required']) {

      const labels: Partial<Record<PatientField, string>> = {
        first_name: 'First name',
        date_of_birth: 'Date of birth',
        gender: 'Gender',
        phone_number: 'Phone number'
      };

      return (labels[field] ?? 'This field') + ' is required.';

    }

    if (errors['nameFormat']) {
      return 'Use letters, spaces, apostrophes or hyphens.';
    }

    if (errors['maxlength']) {
      return 'Maximum ' +
        errors['maxlength'].requiredLength +
        ' characters.';
    }

    if (errors['futureDate']) {
      return 'Date of birth cannot be in the future.';
    }

    if (errors['invalidDate']) {
      return 'Enter a valid date of birth.';
    }

    if (errors['email']) {
      return 'Enter a valid email address.';
    }

    if (errors['pattern']) {

      return field === 'phone_number'
        ? 'Enter a valid 10-digit phone number.'
        : 'Select a valid gender.';

    }

    return 'Check this value.';

  }

  // =====================================
  // CHECK EXISTING PATIENTS
  // =====================================

  checkExistingPatients(): void {

    const control = this.patientForm.controls.phone_number;

    control.markAsTouched();

    if (
      control.invalid ||
      this.lookupLoading ||
      this.loading ||
      this.registeredPatient
    ) {
      return;
    }

    const phone = control.value;

    const requestVersion = ++this.lookupVersion;

    this.lookupLoading = true;
    this.lookupComplete = false;
    this.lookupError = '';

    this.matchingPatients = [];

    this.patientService.getPatients(phone)
      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          if (requestVersion === this.lookupVersion) {
            this.lookupLoading = false;
          }

        })

      )
      .subscribe({

        next: patients => {

          if (requestVersion !== this.lookupVersion) {
            return;
          }

          // Exact phone number matches only
          this.matchingPatients = patients.filter(
            patient => patient.phone_number === phone
          );

          this.lookupComplete = true;

        },

        error: () => {

          if (requestVersion !== this.lookupVersion) {
            return;
          }

          this.lookupError =
            'Could not check existing patients. Retry the search, ' +
            'or continue; the server will still validate duplicate registration.';

        }

      });

  }

  // =====================================
  // REGISTER PATIENT
  // =====================================

  submitPatient(): void {

    if (this.loading || this.registeredPatient) {
      return;
    }

    this.errorMessage = '';
    this.serverErrors = {};

    const value = this.patientForm.getRawValue();

    const data: PatientCreateData = {

      ...value,

      first_name: value.first_name.trim(),

      last_name: value.last_name.trim(),

      phone_number: value.phone_number.trim(),

      email: value.email.trim().toLowerCase(),

      address: value.address.trim()

    };

    // Normalize input before validation
    for (const field of PATIENT_FIELDS) {

      if (
        this.patientForm.controls[field].value !== data[field]
      ) {

        this.patientForm.controls[field].setValue(data[field]);

      }

    }

    this.patientForm.controls.date_of_birth
      .updateValueAndValidity();

    if (this.patientForm.invalid) {

      this.patientForm.markAllAsTouched();

      this.errorMessage =
        'Please correct the highlighted fields.';

      return;

    }

    this.loading = true;

    this.patientForm.disable({ emitEvent: false });

    this.patientService.addPatient(data)
      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          this.loading = false;

          this.patientForm.enable({
            emitEvent: false
          });

        })

      )
      .subscribe({

        next: patient => {

          this.registeredPatient = patient;

          this.toastr.success(
            'Patient registered successfully.',
            'Registration complete'
          );

        },

        error: (error: HttpErrorResponse) => {

          this.handleRegistrationError(error);

        }

      });

  }

  // =====================================
  // BACKEND ERROR HANDLING
  // =====================================

  private handleRegistrationError(
    error: HttpErrorResponse
  ): void {

    const body = error.error;

    const messages: string[] = [];

    if (body && typeof body === 'object') {

      for (const field of PATIENT_FIELDS) {

        const message = this.readMessage(body[field]);

        if (message) {
          this.serverErrors[field] = message;
        }

      }

      for (const key of [
        'non_field_errors',
        'detail',
        'message'
      ]) {

        const message = this.readMessage(body[key]);

        if (message) {
          messages.push(message);
        }

      }

    }

    this.errorMessage = messages.join(' ') ||

      (
        Object.keys(this.serverErrors).length

          ? 'Please correct the highlighted fields.'

          : error.status === 0

          ? 'Cannot connect to the server. Check that Django is running.'

          : error.status === 401

          ? 'Your session has expired. Please log in again.'

          : error.status === 403

          ? 'You are not authorized to register patients.'

          : 'Unable to register patient. Please try again.'
      );

    this.toastr.error(
      this.errorMessage,
      'Registration failed'
    );

  }

  private readMessage(value: unknown): string {

    if (typeof value === 'string') {
      return value;
    }

    if (Array.isArray(value)) {

      return value.filter(
        item => typeof item === 'string'
      ).join(' ');

    }

    return '';

  }

  // =====================================
  // BOOK APPOINTMENT
  // =====================================

  bookAppointment(patient: PatientData): void {

    if (this.loading) {
      return;
    }

    this.router.navigate(
      ['/receptionist/appointments/add'],
      {
        queryParams: {
          patient: patient.id
        }
      }
    );

  }

  // =====================================
  // VIEW EXISTING PATIENT
  // =====================================
viewPatient(patient: PatientData): void {

  if (this.loading) {
    return;
  }

  this.router.navigate(

    ['/receptionist/patients'],

    {

      queryParams: {
        view: patient.id
      }

    }

  );

}

  // =====================================
  // REGISTER ANOTHER PATIENT
  // =====================================

  registerAnother(): void {

    this.registeredPatient = null;
    this.errorMessage = '';
    this.serverErrors = {};

    this.patientForm.reset();

  }

  // =====================================
  // BACK TO PATIENT LIST
  // =====================================

  cancel(): void {

    if (!this.loading) {

      this.router.navigate([
        '/receptionist/patients'
      ]);

    }

  }

}