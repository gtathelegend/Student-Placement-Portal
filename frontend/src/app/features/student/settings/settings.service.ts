import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { environment } from '../../../../environments/environment';

export type SettingsTab = 'account' | 'password' | 'notifications';

export interface NotificationPreferences {
  emailDrives: boolean;
  emailInterviews: boolean;
  emailApplications: boolean;
  smsInterviews: boolean;
  smsDrives: boolean;
  pushAll: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class StudentSettingsService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private supabase = inject(SupabaseService);
  private readonly apiUrl = environment.apiUrl;

  readonly activeTab = signal<SettingsTab>('account');
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly accountForm = signal({
    name: '',
    email: '',
    phone: ''
  });

  readonly passwordForm = signal({
    current: '',
    newPass: '',
    confirm: ''
  });

  readonly notifications = signal<NotificationPreferences>({
    emailDrives: true,
    emailInterviews: true,
    emailApplications: true,
    smsInterviews: false,
    smsDrives: false,
    pushAll: true
  });

  private getStudentId(): string | null {
    return this.auth.currentUser()?.id || null;
  }

  async loadAccount(): Promise<void> {
    const id = this.getStudentId();
    if (!id) {
      this.error.set('No authenticated student session found.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    try {
      const profile = await firstValueFrom(
        this.http.get<any>(`${this.apiUrl}/students/${id}`)
      );
      this.accountForm.set({
        name: profile?.name || '',
        email: profile?.email || '',
        phone: profile?.phone || ''
      });
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load account settings');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async saveAccount(name: string, phone: string): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.patch(`${this.apiUrl}/students/${id}`, {
          name: name.trim(),
          phone: phone.trim()
        })
      );
      await this.loadAccount();
    } finally {
      this.saving.set(false);
    }
  }

  async changePassword(newPassword: string): Promise<void> {
    if (!this.supabase.isConfigured()) {
      throw new Error('Password changes require a configured Supabase Auth session.');
    }

    this.saving.set(true);
    try {
      const { error } = await this.supabase.auth.updateUser({ password: newPassword });
      if (error) {
        throw new Error(error.message);
      }
      this.resetPasswordForm();
    } finally {
      this.saving.set(false);
    }
  }

  setTab(tab: SettingsTab): void {
    this.activeTab.set(tab);
  }

  toggleNotification(key: keyof NotificationPreferences): void {
    this.notifications.update(prefs => ({
      ...prefs,
      [key]: !prefs[key]
    }));
  }

  resetPasswordForm(): void {
    this.passwordForm.set({ current: '', newPass: '', confirm: '' });
  }
}
