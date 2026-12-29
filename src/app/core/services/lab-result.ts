
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface LabResultData {
  id: number;
  lab_order: number;
  result_value: string;
  units: string;
  reference_range: string;
  technician_notes: string;
  result_status: 'DRAFT' | 'COMPLETED' | 'RELEASED';
  recorded_by: number;
  recorded_at: string;
  released_at: string | null;
  doctor_review_status: 'PENDING' | 'REVIEWED';
  reviewed_by: number | null;
  reviewed_at: string | null;
}

export interface CreateLabResultRequest {
  result_value: string;
  units: string;
  reference_range: string;
  technician_notes: string;
}

@Injectable({
  providedIn: 'root',
})
export class LabResult {
  private apiUrl = 'http://127.0.0.1:8000/api/lab';

  constructor(private http: HttpClient) {}

  getResults(): Observable<LabResultData[]> {
    return this.http.get<LabResultData[]>(`${this.apiUrl}/results/`);
  }

  recordResult(
    orderId: number,
    data: CreateLabResultRequest
  ): Observable<LabResultData> {
    return this.http.post<LabResultData>(
      `${this.apiUrl}/orders/${orderId}/record-result/`,
      data
    );
  }

  releaseResult(orderId: number): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/orders/${orderId}/release/`,
      {}
    );
  }
}
