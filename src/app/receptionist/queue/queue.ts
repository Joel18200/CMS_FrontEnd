import { CommonModule } from '@angular/common';
import {
  Component, DestroyRef, ElementRef,
  OnInit, ViewChild, inject
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin, timer } from 'rxjs';
import { Appointment, AppointmentData } from '../services/appointment';

interface QueueToken {
  id: number;
  token: string;
  token_number: number;
  status: string;
  queue_date: string;
  doctor_id: number;
  appointment_id: number;
  patient_number: string;
  patient_name: string;
  checked_in_at: string;
  called_at: string | null;
}

interface QueueRow extends QueueToken {
  doctorName: string;
  appointmentStatus: string;
  displayStatus: string;
}

export function mergeQueue(
  tokens: QueueToken[],
  appointments: AppointmentData[]
): QueueRow[] {

  const byId = new Map(
    appointments.map(a => [a.id, a])
  );

  return tokens.map(token => {

    const a = byId.get(token.appointment_id);

    let displayStatus = token.status;

    // Doctor module updates the appointment status.
    // Use it to display actual consultation progress.
    if (!a) {

      displayStatus = 'UNKNOWN';

    } else if ([
      'IN_CONSULTATION',
      'COMPLETED',
      'CANCELLED',
      'NO_SHOW'
    ].includes(a.status)) {

      displayStatus = a.status;

    }

    return {
      ...token,
      doctorName: a?.doctor_name || 'Doctor #' + token.doctor_id,
      appointmentStatus: a?.status || 'UNKNOWN',
      displayStatus
    };

  }).sort((a, b) =>
    a.doctor_id - b.doctor_id ||
    a.token_number - b.token_number
  );

}

@Component({
  selector: 'app-queue',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './queue.html',
  styleUrl: './queue.scss'
})

export class Queue implements OnInit {

  private service = inject(Appointment);
  private destroyRef = inject(DestroyRef);

  @ViewChild('tokenDialog')
  tokenDialog!: ElementRef<HTMLDialogElement>;

  queue: QueueRow[] = [];

  loading = true;
  refreshing = false;
  errorMessage = '';

  lastUpdated: Date | null = null;

  search = '';
  doctorFilter: number | null = null;
  statusFilter = '';

  page = 1;
  pageSize = 10;

  selectedId: number | null = null;

  readonly statuses = [
    'WAITING',
    'CALLED',
    'IN_CONSULTATION',
    'COMPLETED',
    'SKIPPED',
    'NO_SHOW',
    'CANCELLED',
    'UNKNOWN'
  ];


  ngOnInit(): void {

    // Automatically refresh every 15 seconds
    timer(0, 15000).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => this.loadQueue());

  }


  // Load queue and appointment information

  loadQueue(): void {

    if (this.refreshing) return;

    this.refreshing = true;
    this.errorMessage = '';

    forkJoin({

      tokens: this.service.getQueue(),

      appointments: this.service.getAppointments()

    }).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {

        this.loading = false;
        this.refreshing = false;

      })

    ).subscribe({

      next: ({ tokens, appointments }) => {

        this.queue = mergeQueue(tokens, appointments);

        this.lastUpdated = new Date();

        if (
          this.doctorFilter !== null &&
          !this.doctors.some(d => d.id === this.doctorFilter)
        ) {
          this.doctorFilter = null;
        }

        this.page = Math.min(this.page, this.totalPages);

      },

      error: () => {

        this.errorMessage = this.lastUpdated
          ? 'Unable to refresh. Showing the last successful update.'
          : 'Unable to load the consultation queue.';

      }

    });

  }


  // Doctor filter options

  get doctors(): { id: number; name: string }[] {

    const doctors = new Map<number, string>();

    for (const item of this.queue) {

      doctors.set(item.doctor_id, item.doctorName);

    }

    return [...doctors.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));

  }


  // Filter queue

  get filtered(): QueueRow[] {

    const q = this.search.trim().toLowerCase();

    return this.queue.filter(item => {

      const text = [
        item.patient_number,
        item.patient_name,
        item.token,
        item.doctorName,
        item.appointment_id
      ].join(' ').toLowerCase();

      return (!q || text.includes(q)) &&

        (
          this.doctorFilter === null ||
          item.doctor_id === this.doctorFilter
        ) &&

        (
          !this.statusFilter ||
          item.displayStatus === this.statusFilter
        );

    });

  }


  // Status counts

  count(status: string): number {

    return this.queue.filter(
      item => item.displayStatus === status
    ).length;

  }


  // Pagination

  get totalPages(): number {

    return Math.max(
      1,
      Math.ceil(this.filtered.length / this.pageSize)
    );

  }


  get pageRows(): QueueRow[] {

    const start = (this.page - 1) * this.pageSize;

    return this.filtered.slice(
      start,
      start + this.pageSize
    );

  }


  get firstRecord(): number {

    return this.filtered.length
      ? (this.page - 1) * this.pageSize + 1
      : 0;

  }


  get lastRecord(): number {

    return Math.min(
      this.page * this.pageSize,
      this.filtered.length
    );

  }


  resetPage(): void {

    this.page = 1;

  }


  changePage(page: number): void {

    if (page >= 1 && page <= this.totalPages) {

      this.page = page;

    }

  }


  clearFilters(): void {

    this.search = '';
    this.doctorFilter = null;
    this.statusFilter = '';

    this.resetPage();

  }


  // Format statuses

  format(status: string): string {

    return status.toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());

  }


  statusClass(status: string): string {

    return 'status-' +
      status.toLowerCase().replace(/_/g, '-');

  }


  trackToken(_index: number, token: QueueRow): number {

    return token.id;

  }


  // Patient queue details

  get selected(): QueueRow | null {

    return this.queue.find(
      item => item.id === this.selectedId
    ) || null;

  }


  openDetails(item: QueueRow): void {

    this.selectedId = item.id;

    if (!this.tokenDialog.nativeElement.open) {

      this.tokenDialog.nativeElement.showModal();

    }

  }


  closeDetails(): void {

    this.tokenDialog.nativeElement.close();

    this.selectedId = null;

  }

}