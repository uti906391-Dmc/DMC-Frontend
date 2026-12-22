import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environments';
import { Observable } from 'rxjs';
import { LoginResponse } from '../../Interface/login-response';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  Api_Url = environment.apiUrl;

  constructor(private Auth: HttpClient) {}

  login(credentials: any): Observable<LoginResponse> {
    return this.Auth.post<LoginResponse>(`${this.Api_Url}/auth/login`, credentials);
  }

  setToken(token: string) {
    sessionStorage.setItem('token', token);
  }

  getToken(): string | null {
    return sessionStorage.getItem('token');
  }

  logout() {
    sessionStorage.removeItem('token');
    this.clearCookies();
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

clearCookies() {
  document.cookie.split(";").forEach((cookie) => {
    const eqPos = cookie.indexOf("=");
    const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();

    document.cookie =
      name +
      "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
  });
}


}
