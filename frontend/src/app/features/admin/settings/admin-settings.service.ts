import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';

export type AdminSettingsTab = 'university' | 'placement' | 'notifications' | 'account';

@Injectable({
  providedIn: 'root'
})
export class AdminSettingsService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly activeTab = signal<AdminSettingsTab>('university');
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly uniForm = signal({
    name: '',
    location: '',
    website: '',
    placementEmail: '',
    academicYear: ''
  });

  readonly placementConfig = signal({
    minCgpa: '6.0',
    maxBacklogs: '0',
    placementSeasonStart: '2026-11-01',
    placementSeasonEnd: '2027-04-30',
    allowMultipleOffers: false
  });

  readonly notifSettings = signal({
    sendEmailOnApplication: true,
    sendEmailOnShortlist: true,
    sendEmailOnInterview: true,
    sendSMSReminders: false,
    dailyDigest: true
  });

  async loadSettings(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const data = await firstValueFrom(
        this.http.get<any>(`${this.apiUrl}/settings`)
      );

      if (data && Object.keys(data).length > 0) {
        this.uniForm.set({
          name: data.university_name || '',
          location: data.location || '',
          website: data.website || '',
          placementEmail: data.placement_email || '',
          academicYear: data.academic_year || ''
        });
        this.placementConfig.set({
          minCgpa: String(data.min_cgpa ?? '6.0'),
          maxBacklogs: String(data.max_backlogs ?? '0'),
          placementSeasonStart: data.placement_season_start || '2026-11-01',
          placementSeasonEnd: data.placement_season_end || '2027-04-30',
          allowMultipleOffers: Boolean(data.allow_multiple_offers)
        });
        this.notifSettings.set({
          sendEmailOnApplication: data.send_email_on_application !== false,
          sendEmailOnShortlist: data.send_email_on_shortlist !== false,
          sendEmailOnInterview: data.send_email_on_interview !== false,
          sendSMSReminders: Boolean(data.send_sms_reminders),
          dailyDigest: data.daily_digest !== false
        });
      }
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load portal settings');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async saveSettings(): Promise<void> {
    const uni = this.uniForm();
    const cfg = this.placementConfig();
    const notif = this.notifSettings();

    const payload = {
      university_name: uni.name,
      location: uni.location,
      website: uni.website,
      placement_email: uni.placementEmail,
      academic_year: uni.academicYear,
      min_cgpa: parseFloat(cfg.minCgpa) || 0,
      max_backlogs: parseInt(cfg.maxBacklogs, 10) || 0,
      placement_season_start: cfg.placementSeasonStart,
      placement_season_end: cfg.placementSeasonEnd,
      allow_multiple_offers: cfg.allowMultipleOffers,
      send_email_on_application: notif.sendEmailOnApplication,
      send_email_on_shortlist: notif.sendEmailOnShortlist,
      send_email_on_interview: notif.sendEmailOnInterview,
      send_sms_reminders: notif.sendSMSReminders,
      daily_digest: notif.dailyDigest
    };

    await firstValueFrom(
      this.http.put(`${this.apiUrl}/settings`, payload)
    );
    await this.loadSettings();
  }

  setTab(tab: AdminSettingsTab): void {
    this.activeTab.set(tab);
  }

  togglePlacementFlag(key: 'allowMultipleOffers'): void {
    this.placementConfig.update(c => ({
      ...c,
      [key]: !c[key]
    }));
  }

  toggleNotif(key: keyof ReturnType<typeof this.notifSettings>): void {
    this.notifSettings.update(n => ({
      ...n,
      [key]: !n[key]
    }));
  }
}
