import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { SupabaseService } from '../../../../core/services/supabase.service';

export type VerificationStatus = 'loading' | 'verified' | 'already_verified' | 'error';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
        <div class="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center mx-auto mb-4">
          <span class="font-bold text-white text-base">CC</span>
        </div>

        @switch (status()) {
          @case ('loading') {
            <h1 class="text-xl font-bold text-slate-900 font-heading">Verifying your email...</h1>
            <p class="text-sm text-slate-500 mt-2">Please wait while we confirm your CampusConnect account.</p>
          }
          @case ('verified') {
            <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-4 mb-6">
              <h1 class="text-xl font-bold text-emerald-900 font-heading">Email verified!</h1>
              <p class="text-sm text-emerald-700 mt-1">{{ message() }}</p>
            </div>
            <button
              type="button"
              (click)="continueToPortal()"
              class="btn-primary w-full justify-center py-2.5 text-sm font-semibold">
              Continue to Dashboard
            </button>
          }
          @case ('already_verified') {
            <div class="rounded-xl bg-indigo-50 border border-indigo-200 p-4 mb-6">
              <h1 class="text-xl font-bold text-indigo-900 font-heading">Email confirmation processed</h1>
              <p class="text-sm text-indigo-700 mt-1">{{ message() }}</p>
            </div>
            <a routerLink="/auth/login" class="btn-primary w-full justify-center py-2.5 text-sm font-semibold">
              Sign In to CampusConnect
            </a>
          }
          @case ('error') {
            <div class="rounded-xl bg-red-50 border border-red-200 p-4 mb-6">
              <h1 class="text-xl font-bold text-red-900 font-heading">Verification failed</h1>
              <p class="text-sm text-red-700 mt-1">{{ message() }}</p>
            </div>
            <div class="flex flex-col gap-2.5">
              <a routerLink="/auth/login" class="btn-primary w-full justify-center py-2.5 text-sm font-semibold">
                Go to Sign In
              </a>
              <a routerLink="/auth/register" class="btn-secondary w-full justify-center py-2.5 text-sm font-medium">
                Register Again
              </a>
            </div>
          }
        }
      </div>
    </div>
  `
})
export class VerifyEmailComponent implements OnInit {
  private auth = inject(AuthService);
  private supabase = inject(SupabaseService);
  private router = inject(Router);

  status = signal<VerificationStatus>('loading');
  message = signal<string>('');

  async ngOnInit(): Promise<void> {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const queryParams = new URLSearchParams(window.location.search);

    const error = hashParams.get('error') || queryParams.get('error');
    const errorCode = hashParams.get('error_code') || queryParams.get('error_code');
    const errorDesc = hashParams.get('error_description') || queryParams.get('error_description');

    if (error || errorCode) {
      this.status.set('error');
      this.message.set(errorDesc || 'This verification link is invalid or has expired. Please sign in or register again.');
      return;
    }

    if (!this.supabase.isConfigured()) {
      this.status.set('error');
      this.message.set('Authentication service is not configured.');
      return;
    }

    try {
      const { data, error: sessionErr } = await this.supabase.auth.getSession();
      if (sessionErr) {
        this.status.set('error');
        this.message.set(sessionErr.message || 'Unable to verify your email link.');
        return;
      }

      if (data.session && (data.session.user?.email_confirmed_at || (data.session.user as any)?.confirmed_at)) {
        await this.auth.syncFromSupabaseSession(data.session);
        this.status.set('verified');
        this.message.set('Your university email address has been confirmed and your session is active.');
      } else if (data.session) {
        this.status.set('already_verified');
        this.message.set('Your email confirmation is pending or already processed. Please sign in to continue.');
      } else {
        this.status.set('error');
        this.message.set('No valid verification token or active session was found. The link may have expired or already been used — please sign in or request a new confirmation email.');
      }
    } catch (err: any) {
      this.status.set('error');
      this.message.set(err?.message || 'Unable to complete email verification.');
    }
  }

  continueToPortal(): void {
    const role = this.auth.userRole();
    if (role === 'admin' || role === 'placement_officer') {
      this.router.navigate(['/admin/dashboard']);
    } else {
      this.router.navigate(['/student/dashboard']);
    }
  }
}
