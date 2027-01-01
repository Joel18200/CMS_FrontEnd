import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class PrescriptionsService {
  private apiUrl = 'http://127.0.0.1:8000/api/pharmacist/';

  constructor(private http: HttpClient) {}

  getPrescriptions() {
    return this.http.get<any>(`${this.apiUrl}patient-prescriptions/`);
  }

  dispensePrescription(prescriptionId: number) {
    return this.http.post<any>(`${this.apiUrl}dispense/`, {
      prescription_id: prescriptionId
    });
  }
}