import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AdminSettingsService, AdminSettingsTab } from './admin-settings.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div class="max-w-3xl mx-auto space-y-5">
      <div>
        <h2 class="page-title">System Settings</h2>
        <p class="text-slate-500 text-sm mt-1">Configure the placement portal for your institution.</p>
      </div>

      <!-- Tab Navigation -->
      <div class="flex gap-1 bg-slate-100 rounded-xl p-1 flex-wrap">
        @for (tab of tabs; track tab.key) {
          <button
            type="button"
            (click)="service.setTab(tab.key)"
            class="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all flex-1 justify-center min-w-0"
            [ngClass]="service.activeTab() === tab.key ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'">
            <lucide-icon [name]="tab.icon" [size]="13"></lucide-icon>
            <span class="truncate">{{ tab.label }}</span>
          </button>
        }
      </div>

      <!-- University Tab -->
      @if (service.activeTab() === 'university') {
        <div class="card p-6 space-y-4">
          <h3 class="font-semibold text-slate-900">University Information</h3>
          
          <div>
            <label class="label">University Name</label>
            <input
              type="text"
              [ngModel]="service.uniForm().name"
              (ngModelChange)="updateUniField('name', $event)"
              class="input text-sm" />
          </div>

          <div>
            <label class="label">Location</label>
            <input
              type="text"
              [ngModel]="service.uniForm().location"
              (ngModelChange)="updateUniField('location', $event)"
              class="input text-sm" />
          </div>

          <div>
            <label class="label">Website</label>
            <input
              type="url"
              [ngModel]="service.uniForm().website"
              (ngModelChange)="updateUniField('website', $event)"
              class="input text-sm" />
          </div>

          <div>
            <label class="label">Placement Email</label>
            <input
              type="email"
              [ngModel]="service.uniForm().placementEmail"
              (ngModelChange)="updateUniField('placementEmail', $event)"
              class="input text-sm" />
          </div>

          <div>
            <label class="label">Academic Year</label>
            <input
              type="text"
              [ngModel]="service.uniForm().academicYear"
              (ngModelChange)="updateUniField('academicYear', $event)"
              class="input text-sm" />
          </div>

          <button (click)="save('Settings saved successfully!')" [disabled]="saving()" class="btn-primary gap-2">
            @if (saving()) {
              <lucide-icon name="loader" [size]="14" class="animate-spin"></lucide-icon>
              <span>Saving...</span>
            } @else {
              <lucide-icon name="save" [size]="14"></lucide-icon>
              <span>Save</span>
            }
          </button>
        </div>
      }

      <!-- Placement Configuration Tab -->
      @if (service.activeTab() === 'placement') {
        <div class="card p-6 space-y-4">
          <h3 class="font-semibold text-slate-900">Placement Configuration</h3>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="label">Minimum CGPA</label>
              <input
                type="number"
                step="0.1"
                [ngModel]="service.placementConfig().minCgpa"
                (ngModelChange)="updatePlacementField('minCgpa', $event)"
                class="input text-sm" />
            </div>

            <div>
              <label class="label">Max Active Backlogs</label>
              <input
                type="number"
                [ngModel]="service.placementConfig().maxBacklogs"
                (ngModelChange)="updatePlacementField('maxBacklogs', $event)"
                class="input text-sm" />
            </div>

            <div>
              <label class="label">Season Start</label>
              <input
                type="date"
                [ngModel]="service.placementConfig().placementSeasonStart"
                (ngModelChange)="updatePlacementField('placementSeasonStart', $event)"
                class="input text-sm" />
            </div>

            <div>
              <label class="label">Season End</label>
              <input
                type="date"
                [ngModel]="service.placementConfig().placementSeasonEnd"
                (ngModelChange)="updatePlacementField('placementSeasonEnd', $event)"
                class="input text-sm" />
            </div>
          </div>

          <label class="flex items-center justify-between cursor-pointer py-1">
            <span class="text-sm text-slate-700">Allow students to hold multiple offers</span>
            <button
              type="button"
              (click)="service.togglePlacementFlag('allowMultipleOffers')"
              class="relative w-10 h-5 rounded-full transition-colors focus:outline-none"
              [ngClass]="service.placementConfig().allowMultipleOffers ? 'bg-indigo-600' : 'bg-slate-200'">
              <div
                class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                [ngClass]="service.placementConfig().allowMultipleOffers ? 'translate-x-5' : 'translate-x-0.5'"></div>
            </button>
          </label>

          <button (click)="save('Placement configuration saved!')" [disabled]="saving()" class="btn-primary gap-2">
            @if (saving()) {
              <lucide-icon name="loader" [size]="14" class="animate-spin"></lucide-icon>
              <span>Saving...</span>
            } @else {
              <lucide-icon name="save" [size]="14"></lucide-icon>
              <span>Save</span>
            }
          </button>
        </div>
      }

      <!-- Notifications Tab -->
      @if (service.activeTab() === 'notifications') {
        <div class="card p-6 space-y-5">
          <h3 class="font-semibold text-slate-900">Notification Settings</h3>

          <div class="space-y-4">
            <label class="flex items-center justify-between cursor-pointer">
              <span class="text-sm text-slate-700">Send Email On Application</span>
              <button
                type="button"
                (click)="service.toggleNotif('sendEmailOnApplication')"
                class="relative w-10 h-5 rounded-full transition-colors focus:outline-none"
                [ngClass]="service.notifSettings().sendEmailOnApplication ? 'bg-indigo-600' : 'bg-slate-200'">
                <div
                  class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                  [ngClass]="service.notifSettings().sendEmailOnApplication ? 'translate-x-5' : 'translate-x-0.5'"></div>
              </button>
            </label>

            <label class="flex items-center justify-between cursor-pointer">
              <span class="text-sm text-slate-700">Send Email On Shortlist</span>
              <button
                type="button"
                (click)="service.toggleNotif('sendEmailOnShortlist')"
                class="relative w-10 h-5 rounded-full transition-colors focus:outline-none"
                [ngClass]="service.notifSettings().sendEmailOnShortlist ? 'bg-indigo-600' : 'bg-slate-200'">
                <div
                  class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                  [ngClass]="service.notifSettings().sendEmailOnShortlist ? 'translate-x-5' : 'translate-x-0.5'"></div>
              </button>
            </label>

            <label class="flex items-center justify-between cursor-pointer">
              <span class="text-sm text-slate-700">Send Email On Interview</span>
              <button
                type="button"
                (click)="service.toggleNotif('sendEmailOnInterview')"
                class="relative w-10 h-5 rounded-full transition-colors focus:outline-none"
                [ngClass]="service.notifSettings().sendEmailOnInterview ? 'bg-indigo-600' : 'bg-slate-200'">
                <div
                  class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                  [ngClass]="service.notifSettings().sendEmailOnInterview ? 'translate-x-5' : 'translate-x-0.5'"></div>
              </button>
            </label>

            <label class="flex items-center justify-between cursor-pointer">
              <span class="text-sm text-slate-700">Send SMS Reminders</span>
              <button
                type="button"
                (click)="service.toggleNotif('sendSMSReminders')"
                class="relative w-10 h-5 rounded-full transition-colors focus:outline-none"
                [ngClass]="service.notifSettings().sendSMSReminders ? 'bg-indigo-600' : 'bg-slate-200'">
                <div
                  class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                  [ngClass]="service.notifSettings().sendSMSReminders ? 'translate-x-5' : 'translate-x-0.5'"></div>
              </button>
            </label>

            <label class="flex items-center justify-between cursor-pointer">
              <span class="text-sm text-slate-700">Daily Digest</span>
              <button
                type="button"
                (click)="service.toggleNotif('dailyDigest')"
                class="relative w-10 h-5 rounded-full transition-colors focus:outline-none"
                [ngClass]="service.notifSettings().dailyDigest ? 'bg-indigo-600' : 'bg-slate-200'">
                <div
                  class="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                  [ngClass]="service.notifSettings().dailyDigest ? 'translate-x-5' : 'translate-x-0.5'"></div>
              </button>
            </label>
          </div>

          <button (click)="save('Notification preferences saved!')" [disabled]="saving()" class="btn-primary gap-2">
            @if (saving()) {
              <lucide-icon name="loader" [size]="14" class="animate-spin"></lucide-icon>
              <span>Saving...</span>
            } @else {
              <lucide-icon name="save" [size]="14"></lucide-icon>
              <span>Save Preferences</span>
            }
          </button>
        </div>
      }

      <!-- Account Tab -->
      @if (service.activeTab() === 'account') {
        <div class="card p-6 space-y-4">
          <h3 class="font-semibold text-slate-900">Admin Account</h3>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="label">Full Name</label>
              <input [ngModel]="accountForm.fullName" (ngModelChange)="accountForm.fullName = $event" class="input text-sm" />
            </div>
            <div>
              <label class="label">Email</label>
              <input [ngModel]="accountForm.email" (ngModelChange)="accountForm.email = $event" class="input text-sm" type="email" />
            </div>
            <div class="col-span-2">
              <label class="label">Role</label>
              <input [value]="accountForm.role" class="input text-sm bg-slate-50 cursor-not-allowed" readonly />
            </div>
          </div>

          <button (click)="save('Account profile updated!')" [disabled]="saving()" class="btn-primary gap-2">
            @if (saving()) {
              <lucide-icon name="loader" [size]="14" class="animate-spin"></lucide-icon>
              <span>Saving...</span>
            } @else {
              <lucide-icon name="save" [size]="14"></lucide-icon>
              <span>Update Account</span>
            }
          </button>
        </div>
      }
    </div>
  `
})
export class AdminSettingsComponent implements OnInit {
  readonly service = inject(AdminSettingsService);
  readonly toast = inject(ToastService);

  readonly saving = signal(false);

  readonly tabs: { key: AdminSettingsTab; label: string; icon: string }[] = [
    { key: 'university', label: 'University', icon: 'building-2' },
    { key: 'placement', label: 'Placement Config', icon: 'calendar' },
    { key: 'notifications', label: 'Notifications', icon: 'bell' },
    { key: 'account', label: 'Account', icon: 'user' }
  ];

  accountForm = {
    fullName: 'Administrator',
    email: '',
    role: 'Administrator'
  };

  ngOnInit(): void {
    this.service.loadSettings().catch(() => {});
  }

  updateUniField(key: string, val: string): void {
    this.service.uniForm.update(f => ({ ...f, [key]: val }));
  }

  updatePlacementField(key: string, val: string): void {
    this.service.placementConfig.update(c => ({ ...c, [key]: val }));
  }

  async save(message: string): Promise<void> {
    this.saving.set(true);
    try {
      await this.service.saveSettings();
      this.toast.success(message);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to save settings');
    } finally {
      this.saving.set(false);
    }
  }
}
