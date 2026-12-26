import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Consultation {

  private apiUrl = 'http://127.0.0.1:8000/api/doctor';

  constructor(private http: HttpClient) {}

  getConsultations(): Observable<any> {
    return this.http.get(`${this.apiUrl}/consultations/`);
  }

  getConsultationById(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/consultations/${id}/`);
  }

  completeConsultation(id: number): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/consultations/${id}/complete/`,
      {}
    );
  }
}