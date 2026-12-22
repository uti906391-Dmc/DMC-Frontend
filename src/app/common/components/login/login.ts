import {DaakFeatures} from './features';
import { UtiLogo, Icon,ThemeSwitch} from '../../../ui';
import { CommonModule } from '@angular/common';
import { Component, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/common/auth-service';
import { LoginResponse } from '../../Interface/login-response';

@Component({
  selector: 'app-login',
  imports: [DaakFeatures,UtiLogo,Icon,ThemeSwitch,ReactiveFormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Login {
  loginForm!: FormGroup;
  loginError: string | null = null;
  pending=false;
  showPassword = false;

  constructor(private fb: FormBuilder, private router: Router, private authService: AuthService,private cdr: ChangeDetectorRef ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit(): void {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    }
  }

  onSubmit() {
    if(this.pending)return;
    this.loginForm.markAllAsTouched();
    this.loginError = null;
    if (this.loginForm.valid) {
      this.pending=true;
      const credentials = { email: this.loginForm.value.email, password: this.loginForm.value.password };
      this.authService.login(credentials).subscribe({
        next: (response: LoginResponse) => {
          this.authService.setToken(response.token);
          this.router.navigate(['/dashboard']);
        },
        error: (error) => {
          this.pending=false;
          this.loginError = error?.error?.message || 'Login failed. Please check your credentials.';
          this.cdr.markForCheck();
        }
      });
    }
  }
}
