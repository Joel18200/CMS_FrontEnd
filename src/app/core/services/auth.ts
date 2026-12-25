import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface LoginResponse {
  access: string;
  refresh: string;
  user: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    role: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class Auth {

  private apiUrl = 'http://127.0.0.1:8000/api/auth/';

  constructor(private http: HttpClient) {}

  login(username: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}login/`,
      { username, password }
    );
  }

  saveSession(response: LoginResponse): void {
    sessionStorage.setItem('access_token', response.access);
    sessionStorage.setItem('refresh_token', response.refresh);
    sessionStorage.setItem('current_user', JSON.stringify(response.user));
  }

  getAccessToken(): string | null {
    return sessionStorage.getItem('access_token');
  }

  getRefreshToken(): string | null {
    return sessionStorage.getItem('refresh_token');
  }

  getCurrentUser(): LoginResponse['user'] | null {
    const user = sessionStorage.getItem('current_user');
    return user ? JSON.parse(user) : null;
  }

  isLoggedIn(): boolean {
    return !!this.getAccessToken();
  }

  logout(): void {
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('refresh_token');
    sessionStorage.removeItem('current_user');
  }

}
