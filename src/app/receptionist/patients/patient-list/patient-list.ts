import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
  afterNextRender
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  AbstractControl,
  FormsModule,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

import {
  Patient,
  PatientCreateData,
  PatientData
} from '../../services/patient';

type Field = keyof PatientCreateData;

const FIELDS: Field[] = [
  'first_name',
  'last_name',
  'date_of_birth',
  'gender',
  'phone_number',
  'email',
  'address'
];

// =====================================
// GET LOCAL DATE
// =====================================

function today(): string {

  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-');

}

// =====================================
// NAME VALIDATION
// =====================================

function nameValidator(
  control: AbstractControl
): ValidationErrors | null {

  const value = String(control.value ?? '').trim();

  if (!value) {
    return { required: true };
  }

  return /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/.test(value)
    ? null
    : { nameFormat: true };

}

// =====================================
// DATE OF BIRTH VALIDATION
// =====================================

function dobValidator(
  control: AbstractControl
): ValidationErrors | null {

  const value = String(control.value ?? '');

  if (!value) {
    return null;
  }

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith('0000-')
  ) {
    return { invalidDate: true };
  }

  const date = new Date(value + 'T00:00:00Z');

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return { invalidDate: true };
  }

  return value > today()
    ? { futureDate: true }
    : null;

}

@Component({
  selector: 'app-patient-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './patient-list.html',
  styleUrl: './patient-list.scss'
})
export class PatientList implements OnInit {

  private patientService = inject(Patient);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toastr = inject(ToastrService);
  private destroyRef = inject(DestroyRef);

  @ViewChild('patientDialog')
  patientDialog!: ElementRef<HTMLDialogElement>;

  // Patient list

  patients: PatientData[] = [];

  searchText = '';
  appliedSearch = '';

  loading = false;
  errorMessage = '';

  // Pagination

  currentPage = 1;
  pageSize = 10;

  private listRequest = 0;

  // Modal

  selectedPatient: PatientData | null = null;

  modalMode: 'view' | 'edit' = 'view';

  detailLoading = false;
  saving = false;
  modalError = '';

  serverErrors: Partial<Record<Field, string>> = {};

  private detailRequest = 0;

  get maxDob(): string {
    return today();
  }

  // =====================================
  // EDIT PATIENT FORM
  // =====================================

  editForm = this.fb.nonNullable.group({

    first_name: ['', [
      nameValidator,
      Validators.maxLength(100)
    ]],

    last_name: ['', Validators.maxLength(100)],

    date_of_birth: ['', [
      Validators.required,
      dobValidator
    ]],

    gender: ['', [
      Validators.required,
      Validators.pattern(/^(Male|Female|Other)$/)
    ]],

    phone_number: ['', [
      Validators.required,
      Validators.pattern(/^\d{10}$/)
    ]],

    email: ['', [
      Validators.email,
      Validators.maxLength(254)
    ]],

    address: ['']

  });

  constructor() {

    // Clear backend errors when fields are corrected

    for (const field of FIELDS) {

      this.editForm.controls[field].valueChanges

        .pipe(takeUntilDestroyed(this.destroyRef))

        .subscribe(() => {

          delete this.serverErrors[field];

          this.modalError = '';

        });

    }

    // Open patient modal when arriving from registration

    afterNextRender(() => {

      const id = Number(
        this.route.snapshot.queryParamMap.get('view')
      );

      if (Number.isSafeInteger(id) && id > 0) {

        this.openPatient(id, 'view');

      }

    });

  }

  ngOnInit(): void {

    this.loadPatients('');

  }

  // =====================================
  // LOAD PATIENTS
  // =====================================

  loadPatients(
    search: string = this.appliedSearch
  ): void {

    const query = search.trim().replace(/\s+/g, ' ');

    this.appliedSearch = query;

    const request = ++this.listRequest;

    this.loading = true;
    this.errorMessage = '';
    this.patients = [];

    // Support full-name searches using the existing API

    const apiQuery = query.includes(' ')
      ? query.split(' ')[0]
      : query;

    this.patientService.getPatients(apiQuery)

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          if (request === this.listRequest) {
            this.loading = false;
          }

        })

      )

      .subscribe({

        next: rows => {

          if (request !== this.listRequest) {
            return;
          }

          const q = query.toLowerCase();

          const matches = rows.filter(
            p => !q || this.matchRank(p, q) < 4
          );

          this.patients = matches.sort(
            (a, b) =>
              this.matchRank(a, q) -
              this.matchRank(b, q)
          );

          this.currentPage = 1;

        },

        error: (error: HttpErrorResponse) => {

          if (request !== this.listRequest) {
            return;
          }

          this.errorMessage =

            this.readMessage(error.error?.detail) ||

            'Unable to load patients. Check your connection and try again.';

        }

      });

  }

  // =====================================
  // SEARCH PRIORITY
  // Phone > Name > Patient ID
  // =====================================

  private matchRank(
    patient: PatientData,
    q: string
  ): number {

    if (!q) {
      return 0;
    }

    if (patient.phone_number.includes(q)) {
      return 0;
    }

    const name = (
      patient.first_name + ' ' + patient.last_name
    ).trim().toLowerCase();

    if (name.includes(q)) {
      return 1;
    }

    if (
      patient.patient_number.toLowerCase() === q ||
      String(patient.id) === q
    ) {
      return 2;
    }

    return 4;

  }

  searchPatients(): void {

    this.loadPatients(this.searchText);

  }

  clearSearch(): void {

    this.searchText = '';

    this.loadPatients('');

  }

  // =====================================
  // PAGINATION
  // =====================================

  get totalPages(): number {

    return Math.max(
      1,
      Math.ceil(this.patients.length / this.pageSize)
    );

  }

  get pagePatients(): PatientData[] {

    const start =
      (this.currentPage - 1) * this.pageSize;

    return this.patients.slice(
      start,
      start + this.pageSize
    );

  }

  get firstRecord(): number {

    return this.patients.length

      ? (this.currentPage - 1) * this.pageSize + 1

      : 0;

  }

  get lastRecord(): number {

    return Math.min(
      this.currentPage * this.pageSize,
      this.patients.length
    );

  }

  changePage(page: number): void {

    if (page >= 1 && page <= this.totalPages) {

      this.currentPage = page;

    }

  }

  changePageSize(size: number): void {

    this.pageSize = size;

    this.currentPage = 1;

  }

  // =====================================
  // OPEN VIEW OR EDIT PATIENT MODAL
  // =====================================

  openPatient(
    id: number,
    mode: 'view' | 'edit'
  ): void {

    if (this.saving) {
      return;
    }

    const request = ++this.detailRequest;

    this.modalMode = mode;
    this.selectedPatient = null;

    this.modalError = '';
    this.serverErrors = {};

    this.detailLoading = true;

    const dialog = this.patientDialog.nativeElement;

    if (!dialog.open) {

      dialog.showModal();

    }

    this.patientService.getPatient(id)

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          if (request === this.detailRequest) {

            this.detailLoading = false;

          }

        })

      )

      .subscribe({

        next: patient => {

          if (request !== this.detailRequest) {
            return;
          }

          this.selectedPatient = patient;

          this.fillEditForm(patient);

        },

        error: (error: HttpErrorResponse) => {

          if (request !== this.detailRequest) {
            return;
          }

          this.modalError =

            this.readMessage(error.error?.detail) ||

            'Unable to load patient details.';

        }

      });

  }

  // =====================================
  // LOAD EXISTING PATIENT INTO EDIT FORM
  // =====================================

  private fillEditForm(patient: PatientData): void {

    this.editForm.reset({

      first_name: patient.first_name,

      last_name: patient.last_name || '',

      date_of_birth: patient.date_of_birth,

      gender: patient.gender,

      phone_number: patient.phone_number,

      email: patient.email || '',

      address: patient.address || ''

    }, {

      emitEvent: false

    });

  }

  startEdit(): void {

    if (!this.selectedPatient) {
      return;
    }

    this.fillEditForm(this.selectedPatient);

    this.modalMode = 'edit';

    this.modalError = '';

    this.serverErrors = {};

  }

  cancelEdit(): void {

    if (this.saving || !this.selectedPatient) {
      return;
    }

    this.fillEditForm(this.selectedPatient);

    this.modalMode = 'view';

    this.modalError = '';

    this.serverErrors = {};

  }

  // =====================================
  // CLOSE MODAL
  // =====================================

  closeDialog(): void {

    if (this.saving) {
      return;
    }

    ++this.detailRequest;

    this.patientDialog.nativeElement.close();

    this.selectedPatient = null;

    this.detailLoading = false;

    this.modalError = '';

    if (this.route.snapshot.queryParamMap.has('view')) {

      this.router.navigate([], {

        relativeTo: this.route,

        queryParams: {
          view: null
        },

        queryParamsHandling: 'merge',

        replaceUrl: true

      });

    }

  }

  onDialogCancel(event: Event): void {

    event.preventDefault();

    this.closeDialog();

  }

  // =====================================
  // DIRECT APPOINTMENT BOOKING
  // =====================================

  bookAppointment(patient: PatientData): void {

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
  // FIELD ERROR MESSAGES
  // =====================================

  fieldError(field: Field): string {

    if (this.serverErrors[field]) {

      return this.serverErrors[field]!;

    }

    const control = this.editForm.controls[field];

    if (!control.touched || !control.errors) {

      return '';

    }

    const e = control.errors;

    if (e['required']) {

      return 'This field is required.';

    }

    if (e['nameFormat']) {

      return 'Use letters, spaces, apostrophes or hyphens.';

    }

    if (e['maxlength']) {

      return 'Maximum ' +
        e['maxlength'].requiredLength +
        ' characters.';

    }

    if (e['futureDate']) {

      return 'Date of birth cannot be in the future.';

    }

    if (e['invalidDate']) {

      return 'Enter a valid date of birth.';

    }

    if (e['email']) {

      return 'Enter a valid email address.';

    }

    if (e['pattern']) {

      return field === 'phone_number'

        ? 'Enter a valid 10-digit phone number.'

        : 'Select a valid gender.';

    }

    return 'Check this value.';

  }

  // =====================================
  // UPDATE PATIENT
  // =====================================

  updatePatient(): void {

    if (!this.selectedPatient || this.saving) {
      return;
    }

    this.serverErrors = {};

    this.modalError = '';

    const value = this.editForm.getRawValue();

    const data: PatientCreateData = {

      ...value,

      first_name: value.first_name.trim(),

      last_name: value.last_name.trim(),

      phone_number: value.phone_number.trim(),

      email: value.email.trim().toLowerCase(),

      address: value.address.trim()

    };

    this.editForm.patchValue(data);

    this.editForm.controls.date_of_birth
      .updateValueAndValidity();

    if (this.editForm.invalid) {

      this.editForm.markAllAsTouched();

      this.modalError =
        'Please correct the highlighted fields.';

      return;

    }

    this.saving = true;

    this.editForm.disable({
      emitEvent: false
    });

    const id = this.selectedPatient.id;

    this.patientService.updatePatient(id, data)

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          this.saving = false;

          this.editForm.enable({
            emitEvent: false
          });

        })

      )

      .subscribe({

        next: patient => {

          this.selectedPatient = patient;

          this.fillEditForm(patient);

          this.modalMode = 'view';

          this.toastr.success(
            'Patient updated successfully.'
          );

          this.loadPatients();

        },

        error: (error: HttpErrorResponse) => {

          const body = error.error;

          if (body && typeof body === 'object') {

            for (const field of FIELDS) {

              const message = this.readMessage(body[field]);

              if (message) {

                this.serverErrors[field] = message;

              }

            }

          }

          this.modalError =

            this.readMessage(body?.non_field_errors) ||

            this.readMessage(body?.detail) ||

            (
              Object.keys(this.serverErrors).length

                ? 'Please correct the highlighted fields.'

                : 'Unable to update the patient. Please try again.'
            );

        }

      });

  }

  private readMessage(value: unknown): string {

    if (typeof value === 'string') {
      return value;
    }

    if (Array.isArray(value)) {

      return value.filter(
        v => typeof v === 'string'
      ).join(' ');

    }

    return '';

  }

}