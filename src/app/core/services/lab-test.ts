
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { LabTest } from '../models/lab-test';

@Injectable({
  providedIn: 'root',
})
export class LabTestService {

  private apiUrl = 'http://127.0.0.1:8000/api/lab/tests/';

  constructor(private http: HttpClient) {}

  getLabTests(): Observable<LabTest[]> {
    return this.http.get<LabTest[]>(this.apiUrl);
  }

  createLabTest(data: Partial<LabTest>): Observable<LabTest> {
    return this.http.post<LabTest>(this.apiUrl, data);
  }


updateLabTestPrice(id: number, price: string): Observable<LabTest> {
  return this.http.patch<LabTest>(`${this.apiUrl}${id}/`, { price });
}

}
