
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  AdminDashboard,
  Staff,
  CreateStaff,
  UpdateStaff,
  ResetStaffPassword,
  AuditLog,
  PaginatedResponse
} from '../../core/models/admin';

@Injectable({
  providedIn: 'root'
})
export class Admin {

  private readonly apiUrl = 'http://127.0.0.1:8000/api/admin/';

  constructor(private http: HttpClient) {}

  getDashboard(): Observable<AdminDashboard> {
    return this.http.get<AdminDashboard>(
      `${this.apiUrl}dashboard/`
    );
  }

  getStaff(search?: string): Observable<Staff[] | PaginatedResponse<Staff>> {
    let params = new HttpParams();

    if (search?.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<Staff[] | PaginatedResponse<Staff>>(
      `${this.apiUrl}staff/`,
      { params }
    );
  }

  createStaff(data: CreateStaff): Observable<Staff> {
    return this.http.post<Staff>(
      `${this.apiUrl}staff/`,
      data
    );
  }

  updateStaff(id: number, data: UpdateStaff): Observable<Staff> {
    return this.http.patch<Staff>(
      `${this.apiUrl}staff/${id}/`,
      data
    );
  }

  resetStaffPassword(
    id: number,
    data: ResetStaffPassword
  ): Observable<unknown> {
    return this.http.patch(
      `${this.apiUrl}staff/${id}/reset-password/`,
      data
    );
  }

  getAuditLogs(): Observable<AuditLog[] | PaginatedResponse<AuditLog>> {
    return this.http.get<AuditLog[] | PaginatedResponse<AuditLog>>(
      `${this.apiUrl}audit-logs/`
    );
  }
}
