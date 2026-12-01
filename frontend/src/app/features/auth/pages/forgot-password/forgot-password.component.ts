import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../../../core/services/toast.service';
import { AuthService } from '../../../../core/auth/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div class="w-full max-w-md">
        <div class="text-center mb-8">
          <div class="inline-flex items-center gap-2 mb-3">
            <div class="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white text-lg">🎓</div>
            <span class="font-bold text-slate-900 text-xl font-heading">CampusConnect</span>
          </div>
        </div>

        <div class="card p-8">
          @if (!submitted()) {
            <div class="text-center mb-6">
              <h2 class="text-xl font-bold text-slate-900 font-heading">Reset your password</h2>
              <p class="text-slate-500 text-sm mt-1">Enter your email and we'll send reset instructions</p>
            </div>

            <form [formGroup]="forgotForm" (ngSubmit)="onSubmit()" class="space-y-4">
              <div>
                <label class="label">University Email</label>
                <input 
                  formControlName="email" 
                  type="email" 
                  placeholder="name@university.edu.in" 
                  class="input"
                  [ngClass]="{'border-red-400': forgotForm.get('email')?.invalid && forgotForm.get('email')?.touched}" />
                @if (forgotForm.get('email')?.invalid && forgotForm.get('email')?.touched) {
                  <p class="text-red-500 text-xs mt-1">Please enter a valid university email address.</p>
                }
              </div>
              <button 
                type="submit" 
                [disabled]="loading()"
                class="btn-primary w-full justify-center py-2.5">
                @if (loading()) {
                  <span>Sending instructions...</span>
                } @else {
                  <span>Send Reset Link →</span>
                }
              </button>
            </form>
          } @else {
            <div class="text-center py-4">
              <div class="w-12 h-12 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-xl">✓</div>
              <h3 class="font-bold text-slate-900 text-lg mb-1">Check your email</h3>
              <p class="text-sm text-slate-500">We've dispatched password reset instructions to your address.</p>
            </div>
          }

          <div class="border-t border-slate-100 mt-6 pt-5 text-center">
            <a routerLink="/auth/login" class="text-sm text-slate-600 hover:text-indigo-600">← Back to Sign In</a>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  submitted = signal<boolean>(false);
  loading = signal<boolean>(false);

  forgotForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  async onSubmit(): Promise<void> {
    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      this.toast.error('Please enter a valid email address');
      return;
    }

    this.loading.set(true);
    try {
      const email = this.forgotForm.value.email!;
      const ok = await this.auth.resetPassword(email);
      if (ok) {
        this.submitted.set(true);
      }
    } finally {
      this.loading.set(false);
    }
  }
}
