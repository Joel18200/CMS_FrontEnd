
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Auth } from '../../core/services/auth';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  loginForm;
  showPassword = false;
  loading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private auth: Auth,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', [
        Validators.required,
        Validators.minLength(6)
      ]]
    });

    this.loginForm.reset({
      username: '',
      password: ''
    });
  }

  onLogin() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const { username, password } = this.loginForm.getRawValue();

    this.auth.login(username!, password!).subscribe({
      next: (response) => {
        this.auth.saveSession(response);

        const roleRoutes: Record<string, string> = {
          admin: '/admin/dashboard',
          doctor: '/doctor/dashboard',
          receptionist: '/receptionist/dashboard',
          pharmacist: '/pharmacist/dashboard',
          lab_technician: '/lab-technician/dashboard'
        };

        const destination = roleRoutes[response.user.role];

        if (destination) {
          this.router.navigateByUrl(destination, {
            replaceUrl: true
          });
        } else {
          this.auth.logout();
          this.errorMessage = 'Your account has an unrecognized role.';
        }

        this.loading = false;
      },

      error: (error) => {
        this.loading = false;
        this.errorMessage =
          error.error?.detail ||
          error.error?.non_field_errors?.[0] ||
          'Invalid username or password.';
      }
    });
  }
}
