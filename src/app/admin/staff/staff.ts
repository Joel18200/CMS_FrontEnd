
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../core/services/auth';
import { Admin } from '../services/admin';

import {
  Staff as StaffMember,
  CreateStaff,
  UpdateStaff,
  DoctorSchedule,
  PaginatedResponse
} from '../../core/models/admin';

@Component({
  selector: 'app-staff',
  imports: [CommonModule, FormsModule],
  templateUrl: './staff.html',
  styleUrl: './staff.scss',
})
export class Staff implements OnInit {
  currentUserId: number | null = null;
  staffList: StaffMember[] = [];

  searchTerm = '';
  loading = true;
  saving = false;

  errorMessage = '';
  successMessage = '';

  modalType: 'add' | 'edit' | 'view' | 'reset' | null = null;

  selectedStaff: StaffMember | null = null;

  createData: CreateStaff = this.emptyCreateData();

  editData: UpdateStaff = {
    first_name: '',
    last_name: '',
    email: ''
  };

  newPassword = '';
  confirmPassword = '';

  weekDays = [
    { value: 0, label: 'Monday' },
    { value: 1, label: 'Tuesday' },
    { value: 2, label: 'Wednesday' },
    { value: 3, label: 'Thursday' },
    { value: 4, label: 'Friday' },
    { value: 5, label: 'Saturday' },
    { value: 6, label: 'Sunday' }
  ];

  selectedDays: number[] = [];

  scheduleStartTime = '09:00';
  scheduleEndTime = '17:00';
  scheduleEffectiveFrom = this.getTodayDate();

  editSelectedDays: number[] = [];

  editScheduleStartTime = '09:00';
  editScheduleEndTime = '17:00';
  editScheduleEffectiveFrom = this.getTodayDate();

  constructor(
  private adminService: Admin,
  private authService: Auth
) {}

  ngOnInit(): void {
    this.currentUserId = this.authService.getCurrentUser()?.id ?? null;
    this.loadStaff();
  }

  private getTodayDate(): string {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private emptyCreateData(): CreateStaff {
    return {
      username: '',
      password: '',
      first_name: '',
      last_name: '',
      email: '',
      role: 'receptionist',
      consultation_duration_minutes: 15
    };
  }

  loadStaff(search = ''): void {
    this.loading = true;
    this.errorMessage = '';

    this.adminService.getStaff(search).subscribe({
      next: (response) => {
        this.staffList = Array.isArray(response)
          ? response
          : (response as PaginatedResponse<StaffMember>).results;

        this.loading = false;
      },
      error: (error) => {
        console.error('Staff API error:', error);

        this.errorMessage = this.getErrorMessage(
          error,
          'Unable to load staff records.'
        );

        this.loading = false;
      }
    });
  }

  searchStaff(): void {
    this.loadStaff(this.searchTerm.trim());
  }

  canResetPassword(member: StaffMember): boolean {
  return member.role !== 'admin' || member.id !== this.currentUserId;
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.loadStaff();
  }

  openAddModal(): void {
    this.createData = this.emptyCreateData();

    this.selectedDays = [];
    this.scheduleStartTime = '09:00';
    this.scheduleEndTime = '17:00';
    this.scheduleEffectiveFrom = this.getTodayDate();

    this.errorMessage = '';
    this.successMessage = '';

    this.modalType = 'add';
  }

  openViewModal(member: StaffMember): void {
    this.selectedStaff = member;
    this.modalType = 'view';
  }

  openEditModal(member: StaffMember): void {

    if (member.role === 'admin') {
      this.showError('Admin accounts cannot be edited here.');
      return;
    }

    this.selectedStaff = member;

    this.editData = {
      first_name: member.first_name,
      last_name: member.last_name,
      email: member.email
    };

    // Load the doctor's existing schedules.
    if (member.role === 'doctor') {

      const schedules = member.schedules || [];

      this.editSelectedDays = schedules.map(
        schedule => Number(schedule.day_of_week)
      );

      if (schedules.length > 0) {

        this.editScheduleStartTime =
          schedules[0].start_time.substring(0, 5);

        this.editScheduleEndTime =
          schedules[0].end_time.substring(0, 5);

        this.editScheduleEffectiveFrom =
          schedules[0].effective_from;

      } else {

        this.editSelectedDays = [];
        this.editScheduleStartTime = '09:00';
        this.editScheduleEndTime = '17:00';
        this.editScheduleEffectiveFrom = this.getTodayDate();

      }

    }

    this.errorMessage = '';
    this.modalType = 'edit';
  }


  openResetModal(member: StaffMember): void {

    // Prevent an Admin from resetting their own password.
    if (member.role === 'admin' && member.id === this.currentUserId) {
      this.showError('You cannot reset your own Admin password here.');
      return;
    }

    this.selectedStaff = member;

    this.newPassword = '';
    this.confirmPassword = '';

    this.errorMessage = '';
    this.modalType = 'reset';
  }

  closeModal(): void {

    if (this.saving) {
      return;
    }

    this.modalType = null;
    this.selectedStaff = null;
    this.errorMessage = '';
  }

  onRoleChange(): void {

    if (this.createData.role !== 'doctor') {

      this.createData.specialization = undefined;
      this.createData.qualification = undefined;
      this.createData.registration_number = undefined;
      this.createData.consultation_fee = undefined;
      this.createData.consultation_duration_minutes = 15;

      this.selectedDays = [];
    }

  }

  toggleWorkingDay(day: number): void {

    if (this.selectedDays.includes(day)) {

      this.selectedDays = this.selectedDays.filter(
        selected => selected !== day
      );

    } else {

      this.selectedDays = [...this.selectedDays, day];

    }

  }

  isWorkingDaySelected(day: number): boolean {
    return this.selectedDays.includes(day);
  }

  toggleEditWorkingDay(day: number): void {

    if (this.editSelectedDays.includes(day)) {

      this.editSelectedDays = this.editSelectedDays.filter(
        selected => selected !== day
      );

    } else {

      this.editSelectedDays = [...this.editSelectedDays, day];

    }

  }

  isEditWorkingDaySelected(day: number): boolean {
    return this.editSelectedDays.includes(day);
  }

  private buildDoctorSchedules(
    days: number[],
    startTime: string,
    endTime: string,
    effectiveFrom: string
  ): DoctorSchedule[] {

    return [...days].sort((a, b) => a - b).map(day => ({
      day_of_week: day,
      start_time: `${startTime}:00`,
      end_time: `${endTime}:00`,
      effective_from: effectiveFrom
    }));

  }

  createStaff(): void {

    this.errorMessage = '';

    if (
      !this.createData.username.trim() ||
      !this.createData.password ||
      !this.createData.first_name.trim() ||
      !this.createData.last_name.trim() ||
      !this.createData.email.trim()
    ) {

      this.errorMessage = 'Please complete all required fields.';
      return;

    }

    if (this.createData.role === 'doctor') {

      if (
        !this.createData.specialization?.trim() ||
        !this.createData.qualification?.trim() ||
        !this.createData.registration_number?.trim() ||
        this.createData.consultation_fee === undefined ||
        this.createData.consultation_fee === null
      ) {

        this.errorMessage = 'Please complete all doctor-specific fields.';
        return;

      }

      if (this.selectedDays.length === 0) {
        this.errorMessage = 'Please select at least one working day.';
        return;
      }

      if (this.scheduleEndTime <= this.scheduleStartTime) {
        this.errorMessage = 'End time must be later than start time.';
        return;
      }

      if (!this.scheduleEffectiveFrom) {
        this.errorMessage = 'Please select a schedule effective date.';
        return;
      }

      this.createData.schedules = this.buildDoctorSchedules(
        this.selectedDays,
        this.scheduleStartTime,
        this.scheduleEndTime,
        this.scheduleEffectiveFrom
      );

    }

    this.saving = true;

    this.adminService.createStaff(this.createData).subscribe({

      next: () => {

        this.saving = false;
        this.modalType = null;
        this.selectedStaff = null;

        this.showSuccess('Staff member created successfully.');
        this.loadStaff(this.searchTerm);

      },

      error: (error) => {

        this.saving = false;

        this.errorMessage = this.getErrorMessage(
          error,
          'Unable to create staff member.'
        );

      }

    });

  }

  updateStaff(): void {

    if (!this.selectedStaff) {
      return;
    }

    this.errorMessage = '';

    if (
      !this.editData.first_name?.trim() ||
      !this.editData.last_name?.trim() ||
      !this.editData.email?.trim()
    ) {

      this.errorMessage = 'Please complete all required fields.';
      return;

    }

    if (this.selectedStaff.role === 'doctor') {

      if (this.editSelectedDays.length === 0) {
        this.errorMessage = 'Please select at least one working day.';
        return;
      }

      if (this.editScheduleEndTime <= this.editScheduleStartTime) {
        this.errorMessage = 'End time must be later than start time.';
        return;
      }

      if (!this.editScheduleEffectiveFrom) {
        this.errorMessage = 'Please select a schedule effective date.';
        return;
      }

      this.editData.schedules = this.buildDoctorSchedules(
        this.editSelectedDays,
        this.editScheduleStartTime,
        this.editScheduleEndTime,
        this.editScheduleEffectiveFrom
      );

    }

    this.saving = true;

    this.adminService.updateStaff(
      this.selectedStaff.id,
      this.editData
    ).subscribe({

      next: () => {

        this.saving = false;
        this.modalType = null;
        this.selectedStaff = null;

        this.showSuccess('Staff details updated successfully.');
        this.loadStaff(this.searchTerm);

      },

      error: (error) => {

        this.saving = false;

        this.errorMessage = this.getErrorMessage(
          error,
          'Unable to update staff details.'
        );

      }

    });

  }

  toggleStaffStatus(member: StaffMember): void {

    const action = member.is_active ? 'deactivate' : 'activate';

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${member.full_name || member.username}?`
    );

    if (!confirmed) {
      return;
    }

    this.adminService.updateStaff(member.id, {
      is_active: !member.is_active
    }).subscribe({

      next: () => {

        this.showSuccess(
          `Staff account ${action}d successfully.`
        );

        this.loadStaff(this.searchTerm);

      },

      error: (error) => {

        this.showError(
          this.getErrorMessage(
            error,
            `Unable to ${action} staff account.`
          )
        );

      }

    });

  }

  resetPassword(): void {

    if (!this.selectedStaff) {
      return;
    }

    if (!this.newPassword) {
      this.errorMessage = 'Please enter a new password.';
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match.';
      return;
    }

    this.saving = true;
    this.errorMessage = '';

    this.adminService.resetStaffPassword(
      this.selectedStaff.id,
      { new_password: this.newPassword }
    ).subscribe({

      next: () => {

        this.saving = false;
        this.modalType = null;
        this.selectedStaff = null;

        this.showSuccess('Staff password reset successfully.');

      },

      error: (error) => {

        this.saving = false;

        this.errorMessage = this.getErrorMessage(
          error,
          'Unable to reset password.'
        );

      }

    });

  }

  private getErrorMessage(error: any, fallback: string): string {

    const data = error?.error;

    if (typeof data === 'string') {
      return data;
    }

    if (data?.detail) {
      return data.detail;
    }

    if (data && typeof data === 'object') {

      const messages: string[] = [];

      Object.entries(data).forEach(([field, value]) => {

        const message = Array.isArray(value)
          ? value.join(', ')
          : String(value);

        messages.push(`${field}: ${message}`);

      });

      if (messages.length) {
        return messages.join(' | ');
      }

    }

    return fallback;

  }

  private showSuccess(message: string): void {

    this.successMessage = message;
    this.errorMessage = '';

    setTimeout(() => {
      this.successMessage = '';
    }, 4000);

  }

  private showError(message: string): void {

    this.errorMessage = message;

    setTimeout(() => {
      this.errorMessage = '';
    }, 5000);

  }

}
