import { Injectable, signal, computed, inject, effect } from '@angular/core';
import { Router } from '@angular/router';
import { User, UserRole } from '../models';
import { ToastService } from '../services/toast.service';
import { SupabaseService } from '../services/supabase.service';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private router = inject(Router);
  private toast = inject(ToastService);
  private supabase = inject(SupabaseService);

  private currentUserSignal = signal<User | null>(this.loadStoredUser());
  private authTokenSignal = signal<string | null>(localStorage.getItem('cc_token'));

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.currentUserSignal());
  readonly userRole = computed(() => this.currentUserSignal()?.role ?? null);
  readonly userInitials = computed(() => {
    const name = this.currentUserSignal()?.name || '';
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'CC';
  });

  constructor() {
    // If Supabase has an active session, sync user
    if (this.supabase.isConfigured()) {
      const session = this.supabase.session();
      if (session && !this.currentUserSignal()) {
        this.syncFromSupabaseSession(session);
      }
    }

    // Defensive global handler: if PASSWORD_RECOVERY fires after Site URL fallback (e.g. / or /auth/login),
    // redirect to /auth/reset-password once the recovery session is established.
    effect(() => {
      if (this.supabase.isRecoveryMode() && this.supabase.session()) {
        const currentUrl = this.router.url || '';
        if (!currentUrl.startsWith('/auth/reset-password')) {
          this.router.navigate(['/auth/reset-password'], { replaceUrl: true });
        }
      }
    });
  }

  private loadStoredUser(): User | null {
    try {
      const stored = localStorage.getItem('cc_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  async syncFromSupabaseSession(session: any): Promise<void> {
    const sbUser = session.user;
    let role: UserRole = (sbUser.user_metadata?.['role'] as UserRole) || 'student';
    let name = sbUser.user_metadata?.['full_name'] || sbUser.email?.split('@')[0] || 'User';

    try {
      const { data: profile } = await this.supabase
        .from('profiles')
        .select('*')
        .eq('id', sbUser.id)
        .single();

      if (profile) {
        if (profile.role) role = profile.role as UserRole;
        const profileName = profile.name || profile.full_name;
        if (profileName) name = profileName;
      }
    } catch (e) {
      console.warn('[AuthService] Profile fetch deferred:', e);
    }

    const user: User = {
      id: sbUser.id,
      name,
      email: sbUser.email || '',
      role
    };

    this.currentUserSignal.set(user);
    this.authTokenSignal.set(session.access_token);
    localStorage.setItem('cc_user', JSON.stringify(user));
    localStorage.setItem('cc_token', session.access_token);
  }

  async login(email: string, password: string): Promise<boolean> {
    const normalized = email.toLowerCase().trim();

    // 1. Production / Configured Path: Strictly authenticate via Supabase Auth
    if (this.supabase.isConfigured()) {
      if (!password) {
        this.toast.error('Password is required');
        return false;
      }

      try {
        const { data, error } = await this.supabase.auth.signInWithPassword({
          email: normalized,
          password
        });

        if (error || !data.session) {
          this.toast.error(error?.message || 'Invalid email or password');
          return false;
        }

        // Fetch full profile from profile table if available
        let role: UserRole = 'student';
        let profileData: any = null;
        try {
          const { data: profile } = await this.supabase.from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();
          if (profile) {
            profileData = profile;
            if (profile.role) role = profile.role as UserRole;
          }
        } catch {
          role = (data.user.user_metadata?.['role'] as UserRole) || 'student';
        }

        const user: User = {
          id: data.user.id,
          name: profileData?.name || profileData?.full_name || data.user.user_metadata?.['name'] || data.user.user_metadata?.['full_name'] || email.split('@')[0],
          email: normalized,
          role
        };

        this.currentUserSignal.set(user);
        this.authTokenSignal.set(data.session.access_token);
        localStorage.setItem('cc_user', JSON.stringify(user));
        localStorage.setItem('cc_token', data.session.access_token);

        this.toast.success(`Welcome back, ${user.name}!`);
        this.navigateToDashboard(user.role);
        return true;
      } catch (err: any) {
        this.toast.error(err.message || 'Authentication failed');
        return false;
      }
    }

    // Supabase is required — never fall back to demo/mock auth
    this.toast.error('Authentication service is not configured. Please configure Supabase credentials.', 'Configuration Error');
    return false;
  }

  async register(data: { email: string; password?: string; name: string; department?: string; rollNumber?: string }): Promise<boolean> {
    const normalized = data.email.toLowerCase().trim();

    if (this.supabase.isConfigured()) {
      if (!data.password) {
        this.toast.error('Password is required');
        return false;
      }

      try {
        const { data: resData, error } = await this.supabase.auth.signUp({
          email: normalized,
          password: data.password,
          options: {
            emailRedirectTo: this.getAuthRedirectUrl('/auth/verify-email'),
            data: {
              name: data.name,
              full_name: data.name,
              department: data.department || '',
              studentId: data.rollNumber || '',
              role: 'student' // Strictly student
            }
          }
        });

        if (error) {
          this.toast.error(error.message);
          return false;
        }

        // Supabase returns an empty identities array if the user already exists (enumeration protection)
        if (resData.user && Array.isArray(resData.user.identities) && resData.user.identities.length === 0) {
          this.toast.error('An account with this email address already exists. Please sign in or use forgot password.', 'Account Exists');
          this.router.navigate(['/auth/login']);
          return false;
        }

        if (resData.session) {
          this.syncFromSupabaseSession(resData.session);
          this.toast.success('Registration successful! Welcome to CampusConnect.');
          this.router.navigate(['/student/dashboard']);
          return true;
        } else if (resData.user) {
          this.toast.info(
            'Registration successful! Please check your email inbox and confirm your email address before signing in.',
            'Verification Required'
          );
          this.router.navigate(['/auth/login']);
          return true;
        }
      } catch (err: any) {
        this.toast.error(err.message || 'Registration failed');
        return false;
      }
    }

    this.toast.error('Registration service is not configured. Please configure Supabase credentials.', 'Configuration Error');
    return false;
  }

  logout(): void {
    if (this.supabase.isConfigured()) {
      try {
        this.supabase.auth.signOut();
      } catch (e) {
        console.warn('[AuthService] Supabase signOut error:', e);
      }
    }

    localStorage.removeItem('cc_user');
    localStorage.removeItem('cc_token');
    this.currentUserSignal.set(null);
    this.authTokenSignal.set(null);
    this.toast.info('Logged out successfully');
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return this.authTokenSignal();
  }

  async resetPassword(email: string): Promise<boolean> {
    const normalized = email.toLowerCase().trim();
    if (!normalized) {
      this.toast.error('Please enter a valid email address');
      return false;
    }

    if (this.supabase.isConfigured()) {
      try {
        const { error } = await this.supabase.auth.resetPasswordForEmail(normalized, {
          redirectTo: this.getAuthRedirectUrl('/auth/reset-password')
        });
        if (error) {
          this.toast.error(error.message || 'Failed to dispatch password reset email');
          return false;
        }
        this.toast.success('Password reset instructions sent. Please check your inbox.');
        return true;
      } catch (err: any) {
        this.toast.error(err.message || 'Failed to dispatch password reset email');
        return false;
      }
    }

    this.toast.error('Password reset service is not configured. Please configure Supabase credentials.', 'Configuration Error');
    return false;
  }

  async updateRecoveredPassword(newPassword: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.supabase.isConfigured()) {
      const msg = 'Password reset service is not configured. Please configure Supabase credentials.';
      this.toast.error(msg, 'Configuration Error');
      return { ok: false, error: msg };
    }

    try {
      const { error } = await this.supabase.auth.updateUser({ password: newPassword });
      if (error) {
        this.toast.error(error.message || 'Failed to update password');
        return { ok: false, error: error.message || 'Failed to update password' };
      }

      this.supabase.clearRecoveryMode();
      await this.supabase.auth.signOut().catch(() => undefined);
      localStorage.removeItem('cc_user');
      localStorage.removeItem('cc_token');
      this.currentUserSignal.set(null);
      this.authTokenSignal.set(null);

      this.toast.success('Password updated successfully! Please sign in with your new password.');
      this.router.navigate(['/auth/login']);
      return { ok: true };
    } catch (err: any) {
      const msg = err?.message || 'Failed to update password';
      this.toast.error(msg);
      return { ok: false, error: msg };
    }
  }

  getAuthRedirectUrl(path: string): string {
    const base = (environment.frontendUrl || window.location.origin).replace(/\/+$/, '');
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${base}${normalizedPath}`;
  }

  private navigateDashboard(role: string): void {
    this.navigateToDashboard(role);
  }

  private navigateToDashboard(role: string): void {
    if (role === 'admin' || role === 'placement_officer') {
      this.router.navigate(['/admin/dashboard']);
    } else {
      this.router.navigate(['/student/dashboard']);
    }
  }
}
