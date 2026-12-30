
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PatientData {
  id: number;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  phone_number: string;
  email: string;
  address: string;
  created_at?: string;
}

export interface PatientCreateData {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  phone_number: string;
  email: string;
  address: string;
}

@Injectable({
  providedIn: 'root'
})
export class Patient {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/receptionist/patients/';

  // Get all patients or search patients
  getPatients(search: string = ''): Observable<PatientData[]> {

    let params = new HttpParams();

    if (search.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<PatientData[]>(this.apiUrl, { params });
  }

  // Register a new patient
  addPatient(data: PatientCreateData): Observable<PatientData> {
    return this.http.post<PatientData>(this.apiUrl, data);
  }

  // Get one patient
  getPatient(id: number): Observable<PatientData> {
    return this.http.get<PatientData>(`${this.apiUrl}${id}/`);
  }

  // Update patient information
  updatePatient(id: number, data: Partial<PatientCreateData>): Observable<PatientData> {
    return this.http.patch<PatientData>(`${this.apiUrl}${id}/`, data);
  }
}
