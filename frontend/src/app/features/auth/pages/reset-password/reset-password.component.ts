import { Component, OnInit, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { SupabaseService } from '../../../../core/services/supabase.service';

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <div class="mb-6">
          <div class="flex items-center gap-2.5 mb-4">
            <div class="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center">
              <span class="font-bold text-white text-sm">CC</span>
            </div>
            <span class="font-bold text-slate-900 text-lg font-heading">CampusConnect</span>
          </div>
          <h1 class="text-2xl font-bold text-slate-900 font-heading">Set new password</h1>
          <p class="text-slate-500 text-sm mt-1">Choose a strong password for your CampusConnect account.</p>
        </div>

        @if (checkingSession()) {
          <div class="py-8 text-center text-sm text-slate-500">
            Verifying your password recovery link...
          </div>
        } @else if (linkError()) {
          <div class="rounded-xl bg-red-50 border border-red-200 p-4 mb-6">
            <p class="text-sm font-semibold text-red-800">Recovery link invalid or expired</p>
            <p class="text-xs text-red-700 mt-1">{{ linkError() }}</p>
          </div>
          <div class="flex flex-col gap-2.5">
            <a routerLink="/auth/forgot-password" class="btn-primary w-full justify-center py-2.5 text-sm font-semibold">
              Request New Reset Link
            </a>
            <a routerLink="/auth/login" class="btn-secondary w-full justify-center py-2.5 text-sm font-medium">
              Back to Sign In
            </a>
          </div>
        } @else {
          @if (submitError()) {
            <div class="rounded-lg bg-red-50 border border-red-200 p-3 mb-4 text-xs text-red-700">
              {{ submitError() }}
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
            <div>
              <label class="label">New Password</label>
              <div class="relative">
                <input
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  placeholder="Minimum 8 characters"
                  class="input pr-10"
                />
                <button
                  type="button"
                  (click)="showPassword.set(!showPassword())"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-slate-700 border-0 bg-transparent cursor-pointer">
                  {{ showPassword() ? 'Hide' : 'Show' }}
                </button>
              </div>
              @if (form.get('password')?.touched && form.get('password')?.invalid) {
                <p class="text-red-500 text-xs mt-1">Password must be at least 8 characters.</p>
              }
            </div>

            <div>
              <label class="label">Confirm New Password</label>
              <input
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="confirmPassword"
                placeholder="Re-enter your new password"
                class="input"
              />
              @if (form.get('confirmPassword')?.touched && form.hasError('mismatch')) {
                <p class="text-red-500 text-xs mt-1">Passwords do not match.</p>
              }
            </div>

            <button
              type="submit"
              [disabled]="submitting()"
              class="btn-primary w-full justify-center py-2.5 text-sm font-semibold">
              {{ submitting() ? 'Updating password...' : 'Update Password' }}
            </button>
          </form>

          <p class="text-center text-sm text-slate-500 mt-6">
            <a routerLink="/auth/login" class="text-indigo-600 hover:text-indigo-700 font-medium">Back to Sign In</a>
          </p>
        }
      </div>
    </div>
  `
})
export class ResetPasswordComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private supabase = inject(SupabaseService);

  checkingSession = signal(true);
  linkError = signal<string | null>(null);
  submitError = signal<string | null>(null);
  submitting = signal(false);
  showPassword = signal(false);

  form = this.fb.group(
    {
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: passwordsMatchValidator }
  );

  constructor() {
    effect(() => {
      if (this.supabase.isRecoveryMode() || (this.supabase.isInitialized() && this.supabase.session())) {
        if (!this.hasUrlError()) {
          this.linkError.set(null);
          this.checkingSession.set(false);
        }
      }
    });
  }

  async ngOnInit(): Promise<void> {
    const urlError = this.extractUrlError();
    if (urlError) {
      this.linkError.set(urlError);
      this.checkingSession.set(false);
      return;
    }

    if (!this.supabase.isConfigured()) {
      this.linkError.set('Authentication service is not configured.');
      this.checkingSession.set(false);
      return;
    }

    try {
      const { data, error } = await this.supabase.auth.getSession();
      if (error) {
        this.linkError.set(error.message || 'Invalid or expired password recovery link.');
      } else if (data.session || this.supabase.isRecoveryMode()) {
        this.linkError.set(null);
      } else {
        this.linkError.set('This password recovery link has expired or already been used. Please request a new one.');
      }
    } catch (err: any) {
      this.linkError.set(err?.message || 'Unable to verify password recovery link.');
    } finally {
      this.checkingSession.set(false);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);

    const { password } = this.form.value;
    const result = await this.auth.updateRecoveredPassword(password || '');
    if (!result.ok) {
      this.submitError.set(result.error || 'Failed to update password.');
    }
    this.submitting.set(false);
  }

  private hasUrlError(): boolean {
    return !!this.extractUrlError();
  }

  private extractUrlError(): string | null {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const queryParams = new URLSearchParams(window.location.search);
    const error = hashParams.get('error') || queryParams.get('error');
    const errorCode = hashParams.get('error_code') || queryParams.get('error_code');
    const desc = hashParams.get('error_description') || queryParams.get('error_description');
    if (error || errorCode) {
      return desc || 'This password recovery link is invalid or has expired.';
    }
    return null;
  }
}
