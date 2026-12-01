import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Announcement, AnnouncementCategory } from '../../../core/models';
import { environment } from '../../../../environments/environment';

export function mapAnnouncementFromApi(a: any): Announcement {
  return {
    id: a.id,
    title: a.title || '',
    content: a.content || '',
    category: (a.category || 'General') as AnnouncementCategory,
    priority: (a.priority || 'Medium') as Announcement['priority'],
    targetAudience: (a.target_audience || 'All') as Announcement['targetAudience'],
    publishedAt: a.published_at || a.created_at,
    author: a.author || a.profiles?.name || 'Placement Office'
  };
}

@Injectable({
  providedIn: 'root'
})
export class AdminAnnouncementsService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly announcements = signal<Announcement[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly categories: AnnouncementCategory[] = [
    'General',
    'Placement Drive',
    'Interview',
    'Important Notice'
  ];

  readonly priorities = ['High', 'Medium', 'Low'] as const;

  async loadAnnouncements(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const raw = await firstValueFrom(
        this.http.get<any[]>(`${this.apiUrl}/announcements`)
      );
      this.announcements.set((raw || []).map(mapAnnouncementFromApi));
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load announcements');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async publishAnnouncement(form: {
    title: string;
    content: string;
    category: AnnouncementCategory;
    priority: 'High' | 'Medium' | 'Low';
    targetAudience: Announcement['targetAudience'];
  }): Promise<void> {
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/announcements`, form)
    );
    await this.loadAnnouncements();
  }

  async updateAnnouncement(id: string, form: Partial<Announcement>): Promise<void> {
    await firstValueFrom(
      this.http.put(`${this.apiUrl}/announcements/${id}`, form)
    );
    await this.loadAnnouncements();
  }

  async deleteAnnouncement(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${this.apiUrl}/announcements/${id}`)
    );
    await this.loadAnnouncements();
  }

  categoryBadgeClass(category: AnnouncementCategory): string {
    const map: Record<AnnouncementCategory, string> = {
      'General': 'badge-info',
      'Placement Drive': 'badge-purple',
      'Interview': 'badge-warning',
      'Important Notice': 'badge-danger'
    };
    return map[category] || 'badge-slate';
  }
}
