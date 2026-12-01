import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Notification, NotificationCategory } from '../../../core/models';
import { environment } from '../../../../environments/environment';

export function mapNotificationFromApi(n: any): Notification {
  return {
    id: n.id,
    title: n.title || '',
    message: n.message || '',
    category: (n.category || 'Announcement') as NotificationCategory,
    isRead: Boolean(n.is_read),
    createdAt: n.created_at,
    link: n.link || undefined
  };
}

@Injectable({
  providedIn: 'root'
})
export class NotificationsService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly notifications = signal<Notification[]>([]);
  readonly loading = signal<boolean>(false);
  readonly updating = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly categoryFilter = signal<string>('All');
  readonly unreadOnlyFilter = signal<boolean>(false);

  readonly categories: (NotificationCategory | 'All')[] = [
    'All',
    'Announcement',
    'Application',
    'Interview',
    'Drive',
    'Deadline'
  ];

  readonly unreadCount = computed(() =>
    this.notifications().filter(n => !n.isRead).length
  );

  readonly filteredNotifications = computed(() => {
    const cat = this.categoryFilter();
    const unreadOnly = this.unreadOnlyFilter();
    return this.notifications().filter(n => {
      if (unreadOnly && n.isRead) return false;
      if (cat !== 'All' && n.category !== cat) return false;
      return true;
    });
  });

  async loadNotifications(unreadOnly = false): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const url = unreadOnly
        ? `${this.apiUrl}/notifications?unreadOnly=true`
        : `${this.apiUrl}/notifications`;
      const raw = await firstValueFrom(this.http.get<any[]>(url));
      this.notifications.set((raw || []).map(mapNotificationFromApi));
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load notifications');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  setCategory(category: string): void {
    this.categoryFilter.set(category);
  }

  setUnreadOnly(unreadOnly: boolean): void {
    this.unreadOnlyFilter.set(unreadOnly);
  }

  async markAllRead(): Promise<void> {
    this.updating.set(true);
    try {
      await firstValueFrom(
        this.http.patch(`${this.apiUrl}/notifications/read-all`, {})
      );
      await this.loadNotifications();
    } finally {
      this.updating.set(false);
    }
  }

  async markRead(id: string): Promise<void> {
    const target = this.notifications().find(n => n.id === id);
    if (target?.isRead) return;

    this.updating.set(true);
    try {
      await firstValueFrom(
        this.http.patch(`${this.apiUrl}/notifications/${id}/read`, {})
      );
      await this.loadNotifications();
    } finally {
      this.updating.set(false);
    }
  }

  async toggleRead(id: string): Promise<void> {
    const notif = this.notifications().find(n => n.id === id);
    if (!notif?.isRead) {
      await this.markRead(id);
    }
  }

  categoryColor(category: NotificationCategory): string {
    const map: Record<NotificationCategory, string> = {
      Announcement: 'bg-blue-100 text-blue-700',
      Application: 'bg-green-100 text-green-700',
      Interview: 'bg-purple-100 text-purple-700',
      Drive: 'bg-indigo-100 text-indigo-700',
      Deadline: 'bg-red-100 text-red-700'
    };
    return map[category] || 'bg-slate-100 text-slate-700';
  }
}
