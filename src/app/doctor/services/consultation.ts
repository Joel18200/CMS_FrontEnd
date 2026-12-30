
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Consultation {

  private apiUrl = 'http://127.0.0.1:8000/api/doctor';

  constructor(private http: HttpClient) {}

  // Get all consultations
  getConsultations(): Observable<any> {
    return this.http.get(`${this.apiUrl}/consultations/`);
  }

  // Get consultation details
  getConsultationById(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/consultations/${id}/`);
  }

  // Start consultation using appointment ID
  startConsultation(appointmentId: number): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/consultations/`,
      {
        appointment: appointmentId
      }
    );
  }

  // Complete consultation
  completeConsultation(id: number): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/consultations/${id}/complete/`,
      {}
    );
  }
}
