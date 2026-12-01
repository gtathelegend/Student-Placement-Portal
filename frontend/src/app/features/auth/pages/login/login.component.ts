import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen flex">
      <!-- Left – Branding Panel -->
      <div class="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-[#172554] via-[#1E3A8A] to-[#4F46E5] flex-col justify-between p-12 relative overflow-hidden">
        <div class="relative z-10">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white text-xl">🎓</div>
            <div>
              <span class="text-white font-bold text-xl font-heading">CampusConnect</span>
              <p class="text-white/60 text-xs">Student Placement Portal</p>
            </div>
          </div>
        </div>

        <div class="relative z-10 space-y-6">
          <div class="bg-white/10 rounded-2xl p-6 border border-white/20">
            <h3 class="text-white font-bold text-lg mb-2">Campus Recruitment 2026–27</h3>
            <p class="text-white/70 text-sm">48.1% Placement Rate · Over 50 Participating Companies</p>
          </div>
          <div>
            <h2 class="text-3xl font-bold text-white font-heading leading-snug">
              Your Career Journey<br />Starts Here.
            </h2>
            <p class="text-white/70 mt-3 text-sm leading-relaxed">
              Connect with leading recruiters, track applications, prepare for interviews, and achieve placement success.
            </p>
          </div>
        </div>

        <p class="relative z-10 text-white/40 text-xs">
          © 2026 CampusConnect · Vivekananda Global University
        </p>
      </div>

      <!-- Right – Login Form -->
      <div class="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <div class="w-full max-w-md">
          <div class="mb-8">
            <h2 class="text-2xl font-bold text-slate-900 font-heading">Welcome back</h2>
            <p class="text-slate-500 mt-1 text-sm">Sign in to your placement portal account</p>
          </div>

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="space-y-4">
            <div>
              <label class="label">University Email</label>
              <input 
                type="email" 
                formControlName="email"
                placeholder="yourname@university.edu.in"
                class="input"
                [ngClass]="{'border-red-400': loginForm.get('email')?.invalid && loginForm.get('email')?.touched}" />
              @if (loginForm.get('email')?.invalid && loginForm.get('email')?.touched) {
                <p class="text-red-500 text-xs mt-1">Please enter a valid university email address.</p>
              }
            </div>

            <div>
              <label class="label">Password</label>
              <div class="relative">
                <input 
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  placeholder="Enter your password"
                  class="input pr-10" />
                <button 
                  type="button"
                  (click)="togglePassword()"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer">
                  {{ showPassword() ? '🙈' : '👁️' }}
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between">
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" formControlName="rememberMe" class="rounded border-slate-300 text-indigo-600" />
                <span class="text-sm text-slate-600">Remember me</span>
              </label>
              <a routerLink="/auth/forgot-password" class="text-sm text-indigo-600 hover:text-indigo-700 font-medium">Forgot password?</a>
            </div>

            <button 
              type="submit" 
              [disabled]="loading()"
              class="btn-primary w-full justify-center py-2.5 text-sm font-semibold">
              @if (loading()) {
                <span>Signing in...</span>
              } @else {
                <span>Sign In →</span>
              }
            </button>
          </form>

          <p class="text-center text-sm text-slate-500 mt-6">
            Don't have an account? 
            <a routerLink="/auth/register" class="text-indigo-600 hover:text-indigo-700 font-medium">Register here</a>
          </p>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  showPassword = signal<boolean>(false);
  loading = signal<boolean>(false);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
    rememberMe: [false]
  });

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  async onSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    const { email, password } = this.loginForm.value;
    try {
      await this.auth.login(email!, password!);
    } finally {
      this.loading.set(false);
    }
  }
}
