import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { StudentSettingsService, SettingsTab, NotificationPreferences } from './settings.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-student-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div class="max-w-3xl mx-auto space-y-5 animate-in fade-in duration-200">
      <div>
        <h2 class="page-title">Settings</h2>
        <p class="text-slate-500 text-sm mt-1">Manage your account preferences and configurations.</p>
      </div>

      <!-- Tab Navigation -->
      <div class="flex gap-1 bg-slate-100 rounded-xl p-1">
        <button
          type="button"
          (click)="settingsService.setTab('account')"
          class="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all flex-1 justify-center"
          [ngClass]="activeTab() === 'account' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'">
          <lucide-icon name="user" [size]="14"></lucide-icon>
          <span>Account</span>
        </button>

        <button
          type="button"
          (click)="settingsService.setTab('password')"
          class="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all flex-1 justify-center"
          [ngClass]="activeTab() === 'password' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'">
          <lucide-icon name="shield" [size]="14"></lucide-icon>
          <span>Password</span>
        </button>

        <button
          type="button"
          (click)="settingsService.setTab('notifications')"
          class="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all flex-1 justify-center"
          [ngClass]="activeTab() === 'notifications' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'">
          <lucide-icon name="bell" [size]="14"></lucide-icon>
          <span>Notifications</span>
        </button>
      </div>

      <!-- 1. Account Tab -->
      @if (activeTab() === 'account') {
        <div class="card p-6 space-y-5">
          <h3 class="font-semibold text-slate-900">Account Information</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="label">Full Name</label>
              <input
                type="text"
                [(ngModel)]="accountData.name"
                class="input"
              />
            </div>
            <div>
              <label class="label">Phone Number</label>
              <input
                type="tel"
                [(ngModel)]="accountData.phone"
                class="input"
              />
            </div>
            <div class="sm:col-span-2">
              <label class="label">Email Address</label>
              <input
                type="email"
                [ngModel]="accountData.email"
                class="input bg-slate-50 cursor-not-allowed"
                readonly
              />
            </div>
          </div>
          <div class="pt-2">
            <button 
              type="button"
              (click)="saveAccount()" 
              [disabled]="saving()" 
              class="btn-primary gap-2">
              @if (saving()) {
                <lucide-icon name="loader" [size]="14" class="animate-spin"></lucide-icon>
                <span>Saving...</span>
              } @else {
                <lucide-icon name="save" [size]="14"></lucide-icon>
                <span>Save Changes</span>
              }
            </button>
          </div>
        </div>
      }

      <!-- 2. Password Tab -->
      @if (activeTab() === 'password') {
        <div class="card p-6 space-y-5">
          <h3 class="font-semibold text-slate-900">Change Password</h3>
          <div class="space-y-4">
            <div>
              <label class="label">Current Password</label>
              <div class="relative">
                <input
                  [type]="showPass() ? 'text' : 'password'"
                  [(ngModel)]="passwordData.current"
                  class="input pr-10"
                  placeholder="••••••••"
                />
                <button 
                  type="button" 
                  (click)="togglePasswordVisibility()" 
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <lucide-icon [name]="showPass() ? 'eye-off' : 'eye'" [size]="15"></lucide-icon>
                </button>
              </div>
            </div>

            <div>
              <label class="label">New Password</label>
              <div class="relative">
                <input
                  [type]="showPass() ? 'text' : 'password'"
                  [(ngModel)]="passwordData.newPass"
                  class="input pr-10"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div>
              <label class="label">Confirm New Password</label>
              <div class="relative">
                <input
                  [type]="showPass() ? 'text' : 'password'"
                  [(ngModel)]="passwordData.confirm"
                  class="input pr-10"
                  placeholder="••••••••"
                />
              </div>
            </div>
          </div>

          <button 
            type="button"
            (click)="updatePassword()" 
            class="btn-primary gap-2">
            <lucide-icon name="shield" [size]="14"></lucide-icon>
            <span>Update Password</span>
          </button>
        </div>
      }

      <!-- 3. Notifications Tab -->
      @if (activeTab() === 'notifications') {
        <div class="card p-6 space-y-6">
          <h3 class="font-semibold text-slate-900">Notification Preferences</h3>

          <!-- Email Group -->
          <div>
            <h4 class="text-sm font-medium text-slate-700 mb-3">Email Notifications</h4>
            <div class="space-y-3">
              <label class="flex items-center justify-between cursor-pointer">
                <span class="text-sm text-slate-600">New placement drives</span>
                <button
                  type="button"
                  (click)="togglePref('emailDrives')"
                  class="relative w-10 h-5 rounded-full transition-colors"
                  [ngClass]="notifications().emailDrives ? 'bg-indigo-600' : 'bg-slate-200'">
                  <div 
                    class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                    [ngClass]="notifications().emailDrives ? 'translate-x-5' : 'translate-x-0.5'">
                  </div>
                </button>
              </label>

              <label class="flex items-center justify-between cursor-pointer">
                <span class="text-sm text-slate-600">Interview schedules and reminders</span>
                <button
                  type="button"
                  (click)="togglePref('emailInterviews')"
                  class="relative w-10 h-5 rounded-full transition-colors"
                  [ngClass]="notifications().emailInterviews ? 'bg-indigo-600' : 'bg-slate-200'">
                  <div 
                    class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                    [ngClass]="notifications().emailInterviews ? 'translate-x-5' : 'translate-x-0.5'">
                  </div>
                </button>
              </label>

              <label class="flex items-center justify-between cursor-pointer">
                <span class="text-sm text-slate-600">Application status updates</span>
                <button
                  type="button"
                  (click)="togglePref('emailApplications')"
                  class="relative w-10 h-5 rounded-full transition-colors"
                  [ngClass]="notifications().emailApplications ? 'bg-indigo-600' : 'bg-slate-200'">
                  <div 
                    class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                    [ngClass]="notifications().emailApplications ? 'translate-x-5' : 'translate-x-0.5'">
                  </div>
                </button>
              </label>
            </div>
          </div>

          <!-- SMS Group -->
          <div>
            <h4 class="text-sm font-medium text-slate-700 mb-3">SMS Notifications</h4>
            <div class="space-y-3">
              <label class="flex items-center justify-between cursor-pointer">
                <span class="text-sm text-slate-600">Interview reminders (1 day before)</span>
                <button
                  type="button"
                  (click)="togglePref('smsInterviews')"
                  class="relative w-10 h-5 rounded-full transition-colors"
                  [ngClass]="notifications().smsInterviews ? 'bg-indigo-600' : 'bg-slate-200'">
                  <div 
                    class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                    [ngClass]="notifications().smsInterviews ? 'translate-x-5' : 'translate-x-0.5'">
                  </div>
                </button>
              </label>

              <label class="flex items-center justify-between cursor-pointer">
                <span class="text-sm text-slate-600">Urgent placement drive notifications</span>
                <button
                  type="button"
                  (click)="togglePref('smsDrives')"
                  class="relative w-10 h-5 rounded-full transition-colors"
                  [ngClass]="notifications().smsDrives ? 'bg-indigo-600' : 'bg-slate-200'">
                  <div 
                    class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                    [ngClass]="notifications().smsDrives ? 'translate-x-5' : 'translate-x-0.5'">
                  </div>
                </button>
              </label>
            </div>
          </div>

          <!-- Push Group -->
          <div>
            <h4 class="text-sm font-medium text-slate-700 mb-3">Push Notifications</h4>
            <div class="space-y-3">
              <label class="flex items-center justify-between cursor-pointer">
                <span class="text-sm text-slate-600">All in-app notifications</span>
                <button
                  type="button"
                  (click)="togglePref('pushAll')"
                  class="relative w-10 h-5 rounded-full transition-colors"
                  [ngClass]="notifications().pushAll ? 'bg-indigo-600' : 'bg-slate-200'">
                  <div 
                    class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                    [ngClass]="notifications().pushAll ? 'translate-x-5' : 'translate-x-0.5'">
                  </div>
                </button>
              </label>
            </div>
          </div>

          <div class="pt-2">
            <p class="text-xs text-slate-500">
              In-app notifications are automatically delivered for application updates, interviews, and announcements. Per-user email/SMS preference persistence is managed globally by the Placement Office.
            </p>
          </div>
        </div>
      }

    </div>
  `
})
export class StudentSettingsComponent implements OnInit {
  settingsService = inject(StudentSettingsService);
  private toast = inject(ToastService);

  readonly activeTab = this.settingsService.activeTab;
  readonly notifications = this.settingsService.notifications;

  saving = this.settingsService.saving;
  showPass = signal(false);

  accountData = {
    name: '',
    email: '',
    phone: ''
  };

  passwordData = {
    current: '',
    newPass: '',
    confirm: ''
  };

  ngOnInit(): void {
    this.loadAccount();
  }

  async loadAccount(): Promise<void> {
    try {
      await this.settingsService.loadAccount();
      const form = this.settingsService.accountForm();
      this.accountData = { ...form };
    } catch {
      // Handled via settingsService.error()
    }
  }

  togglePasswordVisibility(): void {
    this.showPass.set(!this.showPass());
  }

  async saveAccount(): Promise<void> {
    if (!this.accountData.name.trim()) {
      this.toast.error('Full name is required');
      return;
    }

    try {
      await this.settingsService.saveAccount(this.accountData.name, this.accountData.phone);
      const updated = this.settingsService.accountForm();
      this.accountData = { ...updated };
      this.toast.success('Account information saved successfully!');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to save account information');
    }
  }

  async updatePassword(): Promise<void> {
    if (!this.passwordData.current) {
      this.toast.error('Current password is required');
      return;
    }
    if (!this.passwordData.newPass || this.passwordData.newPass.length < 6) {
      this.toast.error('New password must be at least 6 characters');
      return;
    }
    if (this.passwordData.newPass !== this.passwordData.confirm) {
      this.toast.error('Passwords do not match');
      return;
    }

    try {
      await this.settingsService.changePassword(this.passwordData.newPass);
      this.passwordData = { current: '', newPass: '', confirm: '' };
      this.toast.success('Password updated successfully!');
    } catch (err: any) {
      this.toast.error(err?.message || 'Failed to update password');
    }
  }

  togglePref(key: keyof NotificationPreferences): void {
    this.settingsService.toggleNotification(key);
  }
}
