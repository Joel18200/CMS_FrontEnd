import { CommonModule } from '@angular/common';

import {
  Component,
  DestroyRef,
  OnInit,
  inject
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  AbstractControl,
  FormBuilder,
  FormControl,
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
  PatientData
} from '../../services/patient';

import {
  Appointment,
  AppointmentCreateData,
  AppointmentData,
  DoctorData
} from '../../services/appointment';

type BookingField = keyof AppointmentCreateData;

// Local date

function localToday(): string {

  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')
  ].join('-');

}

// Local time

function localTime(): string {

  const d = new Date();

  return String(d.getHours()).padStart(2, '0') +
    ':' +
    String(d.getMinutes()).padStart(2, '0');

}

// Appointment date validation

function appointmentDateValidator(
  control: AbstractControl
): ValidationErrors | null {

  const value = String(control.value ?? '');

  if (!value) {
    return null;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { invalidDate: true };
  }

  const date = new Date(value + 'T00:00:00Z');

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return { invalidDate: true };
  }

  return value < localToday()
    ? { pastDate: true }
    : null;

}

@Component({
  selector: 'app-add-appointment',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './add-appointment.html',
  styleUrl: './add-appointment.scss'
})
export class AddAppointment implements OnInit {

  private fb = inject(FormBuilder);
  private patientService = inject(Patient);
  private appointmentService = inject(Appointment);

  private router = inject(Router);
  private route = inject(ActivatedRoute);

  private toastr = inject(ToastrService);
  private destroyRef = inject(DestroyRef);

  // Patient search

  patientSearch = new FormControl('', {
    nonNullable: true
  });

  patientResults: PatientData[] = [];

  selectedPatient: PatientData | null = null;

  loadingPatients = false;
  patientSearched = false;
  patientError = '';

  private patientRequest = 0;

  // Doctors

  doctors: DoctorData[] = [];

  loadingDoctors = false;
  doctorError = '';

  private doctorRequest = 0;

  // Slots

  availableSlots: string[] = [];

  loadingSlots = false;
  slotsLoaded = false;
  slotError = '';

  private slotRequest = 0;

  // Appointment submission

  loading = false;
  submitError = '';

  serverErrors: Partial<Record<BookingField, string>> = {};

  createdAppointment: AppointmentData | null = null;

  get today(): string {
    return localToday();
  }

  get isWalkIn(): boolean {
    return this.appointmentForm.controls.booking_type.value === 'WALK_IN';
  }

  // =====================================
  // APPOINTMENT FORM
  // =====================================

  appointmentForm = this.fb.nonNullable.group({

    patient: ['', Validators.required],

    doctor: ['', Validators.required],

    appointment_date: [
      localToday(),
      [
        Validators.required,
        appointmentDateValidator
      ]
    ],

    appointment_time: ['', Validators.required],

    booking_type: [
      'ADVANCE',
      [
        Validators.required,
        Validators.pattern(/^(ADVANCE|WALK_IN)$/)
      ]
    ]

  });

  get selectedDoctor(): DoctorData | undefined {

    return this.doctors.find(

      d => String(d.id) ===
        this.appointmentForm.controls.doctor.value

    );

  }

  // =====================================
  // INITIALIZATION
  // =====================================

  ngOnInit(): void {

    this.patientSearch.valueChanges

      .pipe(takeUntilDestroyed(this.destroyRef))

      .subscribe(() => {

        ++this.patientRequest;

        this.patientResults = [];

        this.loadingPatients = false;
        this.patientSearched = false;
        this.patientError = '';

      });

    // Refresh slots when doctor changes

    this.appointmentForm.controls.doctor.valueChanges

      .pipe(takeUntilDestroyed(this.destroyRef))

      .subscribe(() => {

        delete this.serverErrors.doctor;

        this.submitError = '';

        this.loadAvailableSlots();

      });

    // Refresh slots when date changes

    this.appointmentForm.controls.appointment_date.valueChanges

      .pipe(takeUntilDestroyed(this.destroyRef))

      .subscribe(() => {

        delete this.serverErrors.appointment_date;

        this.submitError = '';

        this.loadAvailableSlots();

      });

    // Walk-in booking automatically selects today

    this.appointmentForm.controls.booking_type.valueChanges

      .pipe(takeUntilDestroyed(this.destroyRef))

      .subscribe(() => {

        delete this.serverErrors.booking_type;

        this.submitError = '';

        if (this.isWalkIn) {

          this.appointmentForm.controls.appointment_date
            .setValue(this.today, {
              emitEvent: false
            });

        }

        this.loadAvailableSlots();

      });

    this.appointmentForm.controls.appointment_time.valueChanges

      .pipe(takeUntilDestroyed(this.destroyRef))

      .subscribe(() => {

        delete this.serverErrors.appointment_time;

        this.submitError = '';

      });

    this.loadDoctors();

    // Patient preselection from UC-02 and UC-03

    const patientId = Number(
      this.route.snapshot.queryParamMap.get('patient')
    );

    if (Number.isSafeInteger(patientId) && patientId > 0) {

      this.loadPreselectedPatient(patientId);

    }

  }

  // =====================================
  // PRESELECT PATIENT
  // =====================================

  private loadPreselectedPatient(id: number): void {

    const request = ++this.patientRequest;

    this.loadingPatients = true;
    this.patientError = '';

    this.patientService.getPatient(id)

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          if (request === this.patientRequest) {

            this.loadingPatients = false;

          }

        })

      )

      .subscribe({

        next: patient => {

          if (request === this.patientRequest) {

            this.selectPatient(patient);

          }

        },

        error: () => {

          if (request === this.patientRequest) {

            this.patientError =
              'Unable to load the patient. Search to select one.';

          }

        }

      });

  }

  // =====================================
  // SEARCH PATIENTS
  // =====================================

  searchPatients(): void {

    if (this.loading || this.selectedPatient) {
      return;
    }

    const query = this.patientSearch.value
      .trim()
      .replace(/\s+/g, ' ');

    if (!query) {

      this.patientSearched = false;

      this.patientError =
        'Enter a phone number, name or patient ID.';

      return;

    }

    const request = ++this.patientRequest;

    this.loadingPatients = true;
    this.patientSearched = false;

    this.patientResults = [];
    this.patientError = '';

    const apiQuery = query.includes(' ')
      ? query.split(' ')[0]
      : query;

    this.patientService.getPatients(apiQuery)

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          if (request === this.patientRequest) {

            this.loadingPatients = false;

          }

        })

      )

      .subscribe({

        next: rows => {

          if (request !== this.patientRequest) {
            return;
          }

          const q = query.toLowerCase();

          this.patientResults = rows

            .filter(p => this.rank(p, q) < 4)

            .sort(
              (a, b) =>
                this.rank(a, q) - this.rank(b, q)
            );

          this.patientSearched = true;

        },

        error: (error: HttpErrorResponse) => {

          if (request !== this.patientRequest) {
            return;
          }

          this.patientError =

            this.message(error.error?.detail) ||

            'Unable to search for patients. Please retry.';

        }

      });

  }

  private rank(
    patient: PatientData,
    q: string
  ): number {

    if (patient.phone_number.includes(q)) {
      return 0;
    }

    if (
      (patient.first_name + ' ' + patient.last_name)
        .trim()
        .toLowerCase()
        .includes(q)
    ) {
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

  selectPatient(patient: PatientData): void {

    if (this.loading) {
      return;
    }

    this.selectedPatient = patient;

    this.appointmentForm.controls.patient
      .setValue(String(patient.id));

    delete this.serverErrors.patient;

    this.submitError = '';

    this.patientResults = [];

    this.patientError = '';

  }

  changePatient(): void {

    if (this.loading) {
      return;
    }

    this.selectedPatient = null;

    this.appointmentForm.controls.patient.setValue('');

    this.patientSearch.reset();

    delete this.serverErrors.patient;

    this.submitError = '';

  }

  // =====================================
  // LOAD DOCTORS
  // =====================================

  loadDoctors(): void {

    const request = ++this.doctorRequest;

    this.loadingDoctors = true;
    this.doctorError = '';

    this.appointmentService.getDoctors()

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          if (request === this.doctorRequest) {

            this.loadingDoctors = false;

          }

        })

      )

      .subscribe({

        next: doctors => {

          if (request !== this.doctorRequest) {
            return;
          }

          this.doctors = doctors;

          if (
            this.appointmentForm.controls.doctor.value &&
            !this.selectedDoctor
          ) {

            this.appointmentForm.controls.doctor
              .setValue('');

          }

        },

        error: (error: HttpErrorResponse) => {

          if (request !== this.doctorRequest) {
            return;
          }

          this.doctors = [];

          this.appointmentForm.controls.doctor.setValue('');

          this.doctorError =

            this.message(error.error?.detail) ||

            'Unable to load doctors. Please retry.';

        }

      });

  }

  // =====================================
  // GET AVAILABLE TIME SLOTS
  // =====================================

  loadAvailableSlots(): void {

    const request = ++this.slotRequest;

    const doctor = this.selectedDoctor;

    const date =
      this.appointmentForm.controls.appointment_date.value;

    this.appointmentForm.controls.appointment_time

      .setValue('', {
        emitEvent: false
      });

    this.availableSlots = [];

    this.slotError = '';
    this.slotsLoaded = false;
    this.loadingSlots = false;

    this.appointmentForm.controls.appointment_date

      .updateValueAndValidity({
        emitEvent: false
      });

    if (
      !doctor ||
      !date ||
      this.appointmentForm.controls.appointment_date.invalid ||
      (this.isWalkIn && date !== this.today)
    ) {
      return;
    }

    this.loadingSlots = true;

    this.appointmentService.getAvailableSlots(
      doctor.id,
      date
    )

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          if (request === this.slotRequest) {

            this.loadingSlots = false;

          }

        })

      )

      .subscribe({

        next: response => {

          if (request !== this.slotRequest) {
            return;
          }

          this.availableSlots =

            response.available_slots.filter(

              slot => date !== this.today ||

                slot.slice(0, 5) > localTime()

            );

          this.slotsLoaded = true;

        },

        error: (error: HttpErrorResponse) => {

          if (request !== this.slotRequest) {
            return;
          }

          this.slotError =

            this.message(error.error?.detail) ||

            this.message(error.error?.date) ||

            this.message(error.error?.doctor) ||

            'Unable to load available slots. Please retry.';

        }

      });

  }

  selectSlot(slot: string): void {

    if (
      !this.loading &&
      !this.loadingSlots &&
      this.availableSlots.includes(slot)
    ) {

      this.appointmentForm.controls.appointment_time
        .setValue(slot);

    }

  }

  // Convert 24-hour time to AM/PM

  formatTime(time: string): string {

    if (!time) {
      return '—';
    }

    const [h, m] = time.split(':');

    const hour = Number(h);

    return (hour % 12 || 12) +
      ':' +
      m +
      (hour < 12 ? ' AM' : ' PM');

  }

  // =====================================
  // FIELD ERRORS
  // =====================================

  fieldError(field: BookingField): string {

    if (this.serverErrors[field]) {

      return this.serverErrors[field]!;

    }

    const control = this.appointmentForm.controls[field];

    if (!control.touched || !control.errors) {
      return '';
    }

    if (control.errors['pastDate']) {

      return 'Choose today or a future date.';

    }

    if (control.errors['invalidDate']) {

      return 'Enter a valid date.';

    }

    const labels: Record<BookingField, string> = {

      patient: 'Select a patient.',

      doctor: 'Select a doctor.',

      appointment_date: 'Select a date.',

      appointment_time: 'Select an available time slot.',

      booking_type: 'Select a valid booking type.'

    };

    return labels[field];

  }

  // =====================================
  // SUBMIT APPOINTMENT
  // =====================================

  submitAppointment(): void {

    if (
      this.loading ||
      this.loadingSlots ||
      this.loadingDoctors ||
      this.createdAppointment
    ) {
      return;
    }

    this.serverErrors = {};

    this.submitError = '';

    this.appointmentForm.controls.appointment_date

      .updateValueAndValidity({
        emitEvent: false
      });

    this.appointmentForm.markAllAsTouched();

    const value = this.appointmentForm.getRawValue();

    if (
      this.appointmentForm.invalid ||
      !this.selectedPatient ||
      !this.selectedDoctor ||
      !this.availableSlots.includes(value.appointment_time)
    ) {

      this.submitError =
        'Select a patient, doctor, valid date and available time slot.';

      return;

    }

    // Walk-in validation

    if (
      this.isWalkIn &&
      value.appointment_date !== this.today
    ) {

      this.submitError =
        'Walk-in appointments are only for today.';

      return;

    }

    // Prevent elapsed time selection

    if (
      value.appointment_date === this.today &&
      value.appointment_time.slice(0, 5) <= localTime()
    ) {

      this.submitError =
        'This time slot has passed. Select a new available slot.';

      this.loadAvailableSlots();

      return;

    }

    const data: AppointmentCreateData = {

      patient: Number(value.patient),

      doctor: Number(value.doctor),

      appointment_date: value.appointment_date,

      appointment_time: value.appointment_time,

      booking_type: value.booking_type

    };

    this.loading = true;

    this.appointmentForm.disable({
      emitEvent: false
    });

    this.patientSearch.disable({
      emitEvent: false
    });

    let refreshSlots = false;

    this.appointmentService.addAppointment(data)

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          this.loading = false;

          this.appointmentForm.enable({
            emitEvent: false
          });

          this.patientSearch.enable({
            emitEvent: false
          });

          if (refreshSlots) {

            this.loadAvailableSlots();

          }

        })

      )

      .subscribe({

        next: result => {

          this.createdAppointment = result;

          this.toastr.success(
            'Appointment created successfully.'
          );

        },

        error: (error: HttpErrorResponse) => {

          const body = error.error;

          const fields: BookingField[] = [

            'patient',
            'doctor',
            'appointment_date',
            'appointment_time',
            'booking_type'

          ];

          for (const field of fields) {

            const msg = this.message(body?.[field]);

            if (msg) {

              this.serverErrors[field] = msg;

            }

          }

          this.submitError =

            this.message(body?.non_field_errors) ||

            this.message(body?.detail) ||

            (

              Object.keys(this.serverErrors).length

                ? 'Please correct the highlighted fields.'

                : error.status === 0

                ? 'Cannot connect to the backend. Please retry.'

                : 'Unable to create the appointment. Please try again.'

            );

          refreshSlots =

            !!this.serverErrors.appointment_time ||

            error.status === 409;

          this.toastr.error(
            this.submitError,
            'Booking failed'
          );

        }

      });

  }

  private message(value: unknown): string {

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

  // =====================================
  // BOOK ANOTHER APPOINTMENT
  // =====================================

  bookAnother(): void {

    this.createdAppointment = null;
    this.selectedPatient = null;

    this.patientSearch.reset();

    this.serverErrors = {};
    this.submitError = '';

    this.appointmentForm.reset({

      patient: '',

      doctor: '',

      appointment_date: this.today,

      appointment_time: '',

      booking_type: 'ADVANCE'

    }, {

      emitEvent: false

    });

    this.loadAvailableSlots();

  }

  cancel(): void {

    if (!this.loading) {

      this.router.navigate([
        '/receptionist/appointments'
      ]);

    }

  }

}