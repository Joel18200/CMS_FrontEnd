import { CommonModule } from '@angular/common';

import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  ViewChild,
  inject
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin, switchMap, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

import {
  LabBillingService,
  LabBill,
  LabPayment,
  PendingLabOrder
} from '../../services/lab-billing';

import { PaymentMethod } from '../../services/appointment';


interface OrderGroup {
  consultationId: number;
  patientName: string;
  patientNumber: string;
  doctorName: string;
  orders: PendingLabOrder[];
}


const MAX_PAISE = 9999999999;


// Convert amount to paise for accurate calculation

function paise(value: string): number {

  if (!/^\d+(\.\d{1,2})?$/.test(String(value))) {
    return NaN;
  }

  const result = Math.round(Number(value) * 100);

  return Number.isSafeInteger(result) &&
    result >= 0 &&
    result <= MAX_PAISE
      ? result
      : NaN;

}


// Group orders belonging to the same consultation

export function groupOrders(
  orders: PendingLabOrder[]
): OrderGroup[] {

  const groups = new Map<number, OrderGroup>();

  for (const order of orders) {

    if (order.status !== 'ORDERED') continue;

    let group = groups.get(order.consultation_id);

    if (!group) {

      group = {
        consultationId: order.consultation_id,
        patientName: order.patient_name,
        patientNumber: order.patient_number,
        doctorName: order.doctor_name,
        orders: []
      };

      groups.set(order.consultation_id, group);

    }

    group.orders.push(order);

  }

  return [...groups.values()].sort((a, b) =>

    Math.max(
      ...b.orders.map(o => Date.parse(o.ordered_at) || 0)
    ) -

    Math.max(
      ...a.orders.map(o => Date.parse(o.ordered_at) || 0)
    )

  );

}


@Component({
  selector: 'app-lab-billing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lab-billing.html',
  styleUrl: './lab-billing.scss'
})

export class LabBilling implements OnInit {

  private service = inject(LabBillingService);
  private toastr = inject(ToastrService);
  private destroyRef = inject(DestroyRef);

  @ViewChild('labDialog')
  labDialog!: ElementRef<HTMLDialogElement>;


  groups: OrderGroup[] = [];
  bills: LabBill[] = [];

  view: 'orders' | 'bills' = 'orders';

  search = '';
  statusFilter = '';

  page = 1;
  pageSize = 10;

  loading = false;
  error = '';

  mode: 'create' | 'bill' = 'create';

  group: OrderGroup | null = null;

  checkedIds = new Set<number>();

  selectedBill: LabBill | null = null;
  receipt: LabPayment | null = null;

  receiptVerified = false;
  detailLoading = false;
  modalError = '';

  saving = false;

  method: PaymentMethod = 'CASH';

  reference = '';
  confirmed = false;

  private request = 0;
  private detailRequest = 0;
  private billId: number | null = null;


  ngOnInit(): void {

    this.load();

  }


  // Load laboratory orders and bills

  load(): void {

    if (this.loading) return;

    const request = ++this.request;

    this.loading = true;
    this.error = '';

    forkJoin({

      orders: this.service.pendingOrders(),
      bills: this.service.bills()

    }).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {

        if (request === this.request) {
          this.loading = false;
        }

      })

    ).subscribe({

      next: ({ orders, bills }) => {

        if (request !== this.request) return;

        this.groups = groupOrders(orders.orders);

        this.bills = [...bills].sort((a, b) =>

          (Date.parse(b.created_at) || 0) -
          (Date.parse(a.created_at) || 0) ||

          b.id - a.id

        );

        this.page = Math.min(
          this.page,
          this.totalPages
        );

      },

      error: err => {

        if (request !== this.request) return;

        this.error = this.errorText(
          err,
          'Unable to load laboratory billing.'
        );

      }

    });

  }


  // Summary cards

  get totalOrders(): number {

    return this.groups.reduce(
      (n, g) => n + g.orders.length,
      0
    );

  }


  get unpaidCount(): number {

    return this.bills.filter(
      b => b.status === 'UNPAID'
    ).length;

  }


  get paidCount(): number {

    return this.bills.filter(
      b => b.status === 'PAID'
    ).length;

  }


  // Search laboratory orders

  get filteredGroups(): OrderGroup[] {

    const q = this.search.trim().toLowerCase();

    return this.groups.filter(g => [

      g.consultationId,
      g.patientName,
      g.patientNumber,
      g.doctorName,

      ...g.orders.map(
        o => o.order_id + ' ' + o.test_name
      )

    ].join(' ').toLowerCase().includes(q));

  }


  // Search and filter generated bills

  get filteredBills(): LabBill[] {

    const q = this.search.trim().toLowerCase();

    return this.bills.filter(b =>

      (!this.statusFilter ||
        b.status === this.statusFilter) &&

      [
        b.id,
        b.consultation,

        ...b.items.map(
          i => i.lab_order + ' ' + i.lab_test_name
        )

      ].join(' ').toLowerCase().includes(q)

    );

  }


  get count(): number {

    return this.view === 'orders'
      ? this.filteredGroups.length
      : this.filteredBills.length;

  }


  // Pagination

  get totalPages(): number {

    return Math.max(
      1,
      Math.ceil(this.count / this.pageSize)
    );

  }


  get pageGroups(): OrderGroup[] {

    return this.filteredGroups.slice(
      (this.page - 1) * this.pageSize,
      this.page * this.pageSize
    );

  }


  get pageBills(): LabBill[] {

    return this.filteredBills.slice(
      (this.page - 1) * this.pageSize,
      this.page * this.pageSize
    );

  }


  setView(view: 'orders' | 'bills'): void {

    this.view = view;
    this.search = '';
    this.statusFilter = '';
    this.page = 1;

  }


  // Calculate estimated totals

  groupTotal(g: OrderGroup): number {

    return g.orders.reduce(
      (sum, o) => sum + paise(o.price),
      0
    ) / 100;

  }


  get selectedOrders(): PendingLabOrder[] {

    return this.group?.orders.filter(
      o => this.checkedIds.has(o.order_id)
    ) ?? [];

  }


  get selectedTotal(): number {

    return this.selectedOrders.reduce(
      (sum, o) => sum + paise(o.price),
      0
    ) / 100;

  }


  get canCreate(): boolean {

    const total = this.selectedTotal;

    return this.selectedOrders.length > 0 &&
      Number.isFinite(total) &&
      total * 100 <= MAX_PAISE &&
      !this.saving;

  }


  // Open create bill modal

  openCreate(group: OrderGroup): void {

    if (this.saving || this.loading) return;

    this.resetDialog();

    this.mode = 'create';
    this.group = group;

    this.checkedIds = new Set(
      group.orders.map(o => o.order_id)
    );

    this.showDialog();

  }


  toggleOrder(id: number, checked: boolean): void {

    if (checked) {

      this.checkedIds.add(id);

    } else {

      this.checkedIds.delete(id);

    }

  }


  // Generate laboratory bill

  create(): void {

    if (!this.canCreate || !this.group) return;

    const selected = this.selectedOrders;

    const consultationId = this.group.consultationId;

    const ids = selected.map(o => o.order_id);

    this.saving = true;
    this.modalError = '';


    // Verify order availability and current prices

    this.service.pendingOrders().pipe(

      switchMap(response => {

        const fresh = new Map(
          response.orders.map(o => [o.order_id, o])
        );

        const unchanged = selected.every(o => {

          const row = fresh.get(o.order_id);

          return row?.consultation_id === consultationId &&
            row.status === 'ORDERED' &&
            paise(row.price) === paise(o.price);

        });

        if (!unchanged) {

          return throwError(() =>
            new Error(
              'Orders or prices changed. Close and reopen the latest order group.'
            )
          );

        }

        return this.service.createBill(ids);

      }),

      takeUntilDestroyed(this.destroyRef),

      finalize(() => this.saving = false)

    ).subscribe({

      next: bill => {

        this.toastr.success(
          'Laboratory bill generated.'
        );

        this.mode = 'bill';
        this.billId = bill.id;

        this.setView('bills');

        this.refreshBill();
        this.load();

      },

      error: err => {

        this.modalError = this.errorText(
          err,
          'Bill could not be created. Refresh before retrying.'
        );

        this.load();

      }

    });

  }


  // Open existing bill

  openBill(id: number): void {

    if (this.saving || this.loading) return;

    this.resetDialog();

    this.mode = 'bill';
    this.billId = id;

    this.showDialog();
    this.refreshBill();

  }


  private showDialog(): void {

    const dialog = this.labDialog.nativeElement;

    if (!dialog.open) {

      dialog.showModal();

    }

  }


  private resetDialog(): void {

    ++this.detailRequest;

    this.group = null;
    this.checkedIds.clear();

    this.billId = null;
    this.selectedBill = null;
    this.receipt = null;

    this.receiptVerified = false;
    this.detailLoading = false;
    this.modalError = '';

    this.method = 'CASH';
    this.reference = '';
    this.confirmed = false;

  }


  close(): void {

    if (this.saving) return;

    this.labDialog.nativeElement.close();

    this.resetDialog();

  }


  onCancel(event: Event): void {

    event.preventDefault();

    this.close();

  }


  // Load latest bill and payment information

  refreshBill(clearError = true): void {

    if (this.billId === null) return;

    if (clearError) {
      this.modalError = '';
    }

    const request = ++this.detailRequest;

    this.detailLoading = true;
    this.receiptVerified = false;
    this.confirmed = false;

    forkJoin({

      bill: this.service.bill(this.billId),

      receipt: this.service.payment(this.billId)

    }).pipe(

      takeUntilDestroyed(this.destroyRef),

      finalize(() => {

        if (request === this.detailRequest) {

          this.detailLoading = false;

        }

      })

    ).subscribe({

      next: ({ bill, receipt }) => {

        if (request !== this.detailRequest) return;

        this.selectedBill = bill;
        this.receipt = receipt;
        this.receiptVerified = true;

        if (this.group?.consultationId !== bill.consultation) {

          this.group = null;

        }

        if (
          bill.status === 'PAID' &&

          (
            receipt?.payment_status !== 'SUCCESSFUL' ||
            receipt.lab_bill !== bill.id ||
            paise(receipt.amount) !== paise(bill.total_amount)
          )

        ) {

          this.modalError =
            'Paid bill and payment receipt do not match. ' +
            'Ask the administrator to reconcile them.';

        }

      },

      error: err => {

        if (request !== this.detailRequest) return;

        this.selectedBill = null;
        this.receipt = null;

        this.modalError = this.errorText(
          err,
          'Unable to verify bill and payment.'
        );

      }

    });

  }


  get paymentMatches(): boolean {

    const b = this.selectedBill;
    const r = this.receipt;

    return !!b &&
      !!r &&
      b.status === 'PAID' &&
      r.payment_status === 'SUCCESSFUL' &&
      r.lab_bill === b.id &&
      Number.isFinite(paise(b.total_amount)) &&
      paise(r.amount) === paise(b.total_amount);

  }


  // Payment validation

  get canPay(): boolean {

    const b = this.selectedBill;

    return !!b &&
      b.status === 'UNPAID' &&

      Number.isFinite(paise(b.total_amount)) &&

      this.receiptVerified &&

      (
        !this.receipt ||

        (
          this.receipt.lab_bill === b.id &&
          this.receipt.payment_status === 'FAILED'
        )
      ) &&

      this.confirmed &&
      !this.saving &&
      !this.detailLoading &&

      (
        this.method !== 'ONLINE' ||
        !!this.reference.trim()
      ) &&

      this.reference.trim().length <= 100;

  }


  // Record laboratory payment

  collect(): void {

    const b = this.selectedBill;

    if (!b || !this.canPay) return;

    const id = b.id;
    const total = paise(b.total_amount);

    const method = this.method;
    const reference = this.reference;

    this.saving = true;
    this.modalError = '';

    forkJoin({

      bill: this.service.bill(id),

      receipt: this.service.payment(id)

    }).pipe(

      switchMap(({ bill, receipt }) => {

        if (

          bill.status !== 'UNPAID' ||

          paise(bill.total_amount) !== total ||

          (
            receipt !== null &&
            (
              receipt.lab_bill !== id ||
              receipt.payment_status !== 'FAILED'
            )
          )

        ) {

          return throwError(() =>
            new Error(
              'Bill or payment status changed. Review the updated bill.'
            )
          );

        }

        return this.service.pay(
          id,
          method,
          reference
        );

      }),

      takeUntilDestroyed(this.destroyRef),

      finalize(() => this.saving = false)

    ).subscribe({

      next: receipt => {

        this.confirmed = false;

        if (

          receipt.payment_status === 'SUCCESSFUL' &&
          receipt.lab_bill === id &&
          paise(receipt.amount) === total

        ) {

          this.toastr.success(
            'Laboratory payment recorded.'
          );

        } else {

          this.modalError =
            'Payment result needs verification. ' +
            'Review the receipt before continuing.';

        }

        this.refreshBill(false);
        this.load();

      },

      error: err => {

        this.confirmed = false;

        this.modalError = this.errorText(
          err,
          'Unable to record payment. Verify the receipt before retrying.'
        );

        this.refreshBill(false);
        this.load();

      }

    });

  }


  // Format status

  format(status: string): string {

    return status.toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());

  }


  // Handle backend errors

  private errorText(err: any, fallback: string): string {

    if (typeof err?.error?.detail === 'string') {

      return err.error.detail;

    }

    if (err?.error && typeof err.error === 'object') {

      for (const val of Object.values(err.error)) {

        if (typeof val === 'string') return val;

        if (Array.isArray(val)) return val.join(' ');

      }

    }

    return err instanceof Error
      ? err.message
      : fallback;

  }

}