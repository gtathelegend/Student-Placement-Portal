import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { NotificationsService } from './notifications.service';
import { ToastService } from '../../../core/services/toast.service';
import { Notification } from '../../../core/models';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, DatePipe, LucideAngularModule],
  template: `
    <div class="max-w-3xl mx-auto space-y-5 animate-in fade-in duration-200">
      <!-- Header -->
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 class="page-title">Notifications</h2>
          <p class="text-slate-500 text-sm mt-1">
            {{ unreadCount() > 0 ? (unreadCount() + ' unread notification' + (unreadCount() > 1 ? 's' : '')) : 'All caught up!' }}
          </p>
        </div>
        @if (unreadCount() > 0) {
          <button
            type="button"
            (click)="markAllRead()"
            [disabled]="notifService.updating()"
            class="btn-secondary text-xs gap-1.5 shadow-sm disabled:opacity-60">
            <lucide-icon name="check-check" [size]="14"></lucide-icon>
            <span>Mark all as read</span>
          </button>
        }
      </div>

      <!-- Category Filter Pills + Unread Only Toggle -->
      <div class="flex gap-2 flex-wrap items-center">
        @for (cat of notifService.categories; track cat) {
          <button
            type="button"
            (click)="notifService.setCategory(cat)"
            class="px-3 py-1.5 rounded-full text-xs font-medium transition-colors border"
            [ngClass]="activeCategory() === cat ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'">
            <span>{{ cat }}</span>
            @if (cat !== 'All') {
              <span class="ml-1.5 opacity-70">
                ({{ getCountForCategory(cat) }})
              </span>
            }
          </button>
        }
        <button
          type="button"
          (click)="notifService.setUnreadOnly(!notifService.unreadOnlyFilter())"
          class="ml-auto px-3 py-1.5 rounded-full text-xs font-medium transition-colors border"
          [ngClass]="notifService.unreadOnlyFilter() ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'">
          Unread only
        </button>
      </div>

      <!-- Notifications List -->
      <div class="space-y-2">
        @if (notifService.loading()) {
          <div class="card p-12 text-center space-y-3">
            <lucide-icon name="loader" [size]="28" class="animate-spin text-indigo-600 mx-auto"></lucide-icon>
            <p class="text-sm text-slate-500">Loading notifications...</p>
          </div>
        } @else if (notifService.error()) {
          <div class="card p-8 text-center space-y-3 border-red-200 bg-red-50/40">
            <lucide-icon name="alert-circle" [size]="28" class="text-red-500 mx-auto"></lucide-icon>
            <p class="text-sm font-medium text-red-700">{{ notifService.error() }}</p>
            <button type="button" (click)="reload()" class="btn-primary text-xs py-1.5 px-4">Retry</button>
          </div>
        } @else if (filteredNotifications().length === 0) {
          <div class="card p-12 text-center">
            <lucide-icon name="bell" [size]="36" class="text-slate-300 mx-auto mb-3"></lucide-icon>
            <p class="text-slate-500 text-sm">No notifications found in this category</p>
          </div>
        } @else {
          @for (notif of filteredNotifications(); track notif.id) {
            <div
              (click)="notifService.markRead(notif.id)"
              class="card p-4 cursor-pointer hover:shadow-card-hover transition-all"
              [ngClass]="!notif.isRead ? 'border-indigo-100 bg-indigo-50/20' : ''">
              
              <div class="flex items-start gap-3">
                <!-- Unread indicator dot -->
                <div
                  class="w-2 h-2 rounded-full mt-2 flex-shrink-0"
                  [ngClass]="!notif.isRead ? 'bg-indigo-600' : 'bg-transparent'">
                </div>

                <div class="flex-1 min-w-0">
                  <div class="flex items-start justify-between gap-2 flex-wrap">
                    <div>
                      <span class="badge text-xs mb-1" [ngClass]="notifService.categoryColor(notif.category)">
                        {{ notif.category }}
                      </span>
                      <p
                        class="text-sm leading-tight"
                        [ngClass]="!notif.isRead ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'">
                        {{ notif.title }}
                      </p>
                    </div>

                    <div class="flex items-center gap-2 flex-shrink-0">
                      <span class="text-xs text-slate-400">{{ notif.createdAt | date:'mediumDate' }}</span>
                      <button
                        type="button"
                        (click)="onToggleRead($event, notif.id)"
                        class="p-1 rounded-full hover:bg-slate-100 transition-colors"
                        [title]="notif.isRead ? 'Mark as unread' : 'Mark as read'">
                        <lucide-icon
                          [name]="notif.isRead ? 'check' : 'check-check'"
                          [size]="13"
                          [class]="notif.isRead ? 'text-slate-300' : 'text-indigo-600'">
                        </lucide-icon>
                      </button>
                    </div>
                  </div>

                  <p class="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {{ notif.message }}
                  </p>
                </div>
              </div>

            </div>
          }
        }
      </div>
    </div>
  `
})
export class NotificationsComponent implements OnInit {
  notifService = inject(NotificationsService);
  private toast = inject(ToastService);

  readonly filteredNotifications = this.notifService.filteredNotifications;
  readonly unreadCount = this.notifService.unreadCount;
  readonly activeCategory = this.notifService.categoryFilter;

  ngOnInit(): void {
    this.reload();
  }

  async reload(): Promise<void> {
    try {
      await this.notifService.loadNotifications();
    } catch {
      // Handled via notifService.error()
    }
  }

  getCountForCategory(cat: string): number {
    return this.notifService.notifications().filter(n => n.category === cat).length;
  }

  async markAllRead(): Promise<void> {
    try {
      await this.notifService.markAllRead();
      this.toast.success('All notifications marked as read');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to mark all as read');
    }
  }

  async onToggleRead(event: MouseEvent, id: string): Promise<void> {
    event.stopPropagation();
    try {
      await this.notifService.toggleRead(id);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to update notification');
    }
  }
}
