import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AdminInterviewsService } from './admin-interviews.service';
import { AdminApplicationsService } from '../applications/admin-applications.service';
import { ToastService } from '../../../core/services/toast.service';
import { Interview } from '../../../core/models';

@Component({
  selector: 'app-admin-interviews',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, DatePipe],
  template: `
    <div class="max-w-6xl mx-auto space-y-5">
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 class="page-title">Interview Management</h2>
          <p class="text-slate-500 text-sm mt-1">Manage and monitor all scheduled interviews.</p>
        </div>
        <button type="button" (click)="openScheduleModal()" class="btn-primary text-sm gap-1.5 shadow-sm">
          <lucide-icon name="plus" [size]="14"></lucide-icon>
          <span>Schedule Interview</span>
        </button>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-3 gap-4">
        <div class="card p-5 text-center">
          <p class="text-2xl font-bold font-heading text-slate-900">{{ service.interviews().length }}</p>
          <p class="text-xs text-slate-500 mt-1">Total Interviews</p>
        </div>
        <div class="card p-5 text-center">
          <p class="text-2xl font-bold font-heading text-indigo-600">{{ service.upcoming().length }}</p>
          <p class="text-xs text-slate-500 mt-1">Upcoming</p>
        </div>
        <div class="card p-5 text-center">
          <p class="text-2xl font-bold font-heading text-green-600">{{ service.completed().length }}</p>
          <p class="text-xs text-slate-500 mt-1">Completed</p>
        </div>
      </div>

      <!-- Upcoming Interviews -->
      <section>
        <h3 class="font-semibold text-slate-700 text-sm mb-3 flex items-center gap-2">
          <lucide-icon name="alert-circle" [size]="14" class="text-amber-500"></lucide-icon>
          Upcoming Interviews
        </h3>
        <div class="card overflow-hidden">
          <table class="w-full">
            <thead class="bg-slate-50 border-b border-slate-100">
              <tr>
                <th class="table-th">Student</th>
                <th class="table-th">Company</th>
                <th class="table-th hidden md:table-cell">Round</th>
                <th class="table-th hidden lg:table-cell">Date & Time</th>
                <th class="table-th">Mode</th>
                <th class="table-th">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50">
              @for (i of service.upcoming(); track i.id) {
                <tr class="hover:bg-slate-50/50 transition-colors">
                  <td class="table-td font-medium text-slate-900">{{ i.studentName }}</td>
                  <td class="table-td text-slate-600">{{ i.companyName }}</td>
                  <td class="table-td hidden md:table-cell text-xs text-slate-500">{{ i.round }}</td>
                  <td class="table-td hidden lg:table-cell">
                    <p class="text-sm text-slate-700">{{ i.date | date:'dd MMM yyyy' }}</p>
                    <p class="text-xs text-slate-400">{{ i.time }}</p>
                  </td>
                  <td class="table-td">
                    <span class="badge" [ngClass]="i.mode === 'Online' ? 'badge-info' : 'badge-slate'">
                      <lucide-icon [name]="i.mode === 'Online' ? 'video' : 'map-pin'" [size]="9"></lucide-icon>
                      {{ i.mode }}
                    </span>
                  </td>
                  <td class="table-td">
                    <div class="flex items-center gap-2">
                      <span class="badge" [ngClass]="service.statusBadgeClass(i.status)">{{ i.status }}</span>
                      <button type="button" (click)="markStatus(i.id, 'Completed')" class="text-xs text-green-600 hover:underline">Complete</button>
                      <button type="button" (click)="markStatus(i.id, 'Cancelled')" class="text-xs text-red-600 hover:underline">Cancel</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="text-center py-8 text-slate-400 text-sm">
                    No upcoming interviews scheduled.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <!-- Completed Interviews -->
      @if (service.completed().length > 0) {
        <section>
          <h3 class="font-semibold text-slate-700 text-sm mb-3 flex items-center gap-2">
            <lucide-icon name="check-circle-2" [size]="14" class="text-green-500"></lucide-icon>
            Completed Interviews
          </h3>
          <div class="card overflow-hidden">
            <table class="w-full">
              <thead class="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th class="table-th">Student</th>
                  <th class="table-th">Company</th>
                  <th class="table-th hidden md:table-cell">Round</th>
                  <th class="table-th hidden lg:table-cell">Date</th>
                  <th class="table-th">Status</th>
                  <th class="table-th hidden xl:table-cell">Feedback</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-50">
                @for (i of service.completed(); track i.id) {
                  <tr class="hover:bg-slate-50/50 transition-colors">
                    <td class="table-td font-medium text-slate-900">{{ i.studentName }}</td>
                    <td class="table-td text-slate-600">{{ i.companyName }}</td>
                    <td class="table-td hidden md:table-cell text-xs text-slate-500">{{ i.round }}</td>
                    <td class="table-td hidden lg:table-cell text-sm text-slate-600">{{ i.date | date:'dd MMM yyyy' }}</td>
                    <td class="table-td">
                      <span class="badge" [ngClass]="service.statusBadgeClass(i.status)">{{ i.status }}</span>
                    </td>
                    <td class="table-td hidden xl:table-cell text-xs text-slate-500 max-w-48 truncate">{{ i.feedback || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      <!-- Schedule Interview Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-md p-6 space-y-4">
            <div class="flex items-center justify-between">
              <h3 class="font-bold text-slate-900 font-heading">Schedule Interview</h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 hover:text-slate-600">
                <lucide-icon name="x" [size]="18"></lucide-icon>
              </button>
            </div>
            <div class="space-y-3">
              <div>
                <label class="label">Application *</label>
                <select [(ngModel)]="form.applicationId" class="input text-sm">
                  @for (app of appsService.applications(); track app.id) {
                    <option [value]="app.id">{{ app.student?.name || 'Student' }} — {{ app.companyName }} ({{ app.jobTitle }})</option>
                  }
                </select>
              </div>
              <div>
                <label class="label">Round *</label>
                <input [(ngModel)]="form.round" placeholder="e.g. Technical Round 1" class="input text-sm" />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="label">Date *</label>
                  <input type="date" [(ngModel)]="form.date" class="input text-sm" />
                </div>
                <div>
                  <label class="label">Time *</label>
                  <input [(ngModel)]="form.time" placeholder="e.g. 10:30 AM" class="input text-sm" />
                </div>
              </div>
              <div>
                <label class="label">Mode</label>
                <select [(ngModel)]="form.mode" class="input text-sm">
                  <option value="Online">Online</option>
                  <option value="In-person">In-person</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label class="label">Meeting Link / Venue</label>
                <input [(ngModel)]="form.meetingLink" placeholder="https://meet..." class="input text-sm" />
              </div>
            </div>
            <div class="flex gap-2 justify-end pt-2">
              <button type="button" (click)="showModal.set(false)" class="btn-secondary text-xs py-1.5 px-4">Cancel</button>
              <button type="button" (click)="submitSchedule()" [disabled]="saving()" class="btn-primary text-xs py-1.5 px-4">
                {{ saving() ? 'Scheduling...' : 'Schedule' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminInterviewsComponent implements OnInit {
  readonly service = inject(AdminInterviewsService);
  readonly appsService = inject(AdminApplicationsService);
  private toast = inject(ToastService);

  showModal = signal(false);
  saving = signal(false);
  form = {
    applicationId: '',
    round: 'Technical Round 1',
    date: '',
    time: '10:30 AM',
    mode: 'Online' as Interview['mode'],
    meetingLink: '',
    venue: ''
  };

  ngOnInit(): void {
    this.service.loadInterviews().catch(() => {});
    this.appsService.loadApplications().catch(() => {});
  }

  openScheduleModal(): void {
    const apps = this.appsService.applications();
    this.form = {
      applicationId: apps[0]?.id || '',
      round: 'Technical Round 1',
      date: new Date().toISOString().split('T')[0],
      time: '10:30 AM',
      mode: 'Online',
      meetingLink: '',
      venue: ''
    };
    this.showModal.set(true);
  }

  async submitSchedule(): Promise<void> {
    if (!this.form.applicationId || !this.form.round.trim() || !this.form.date || !this.form.time.trim()) {
      this.toast.error('Application, round, date, and time are required');
      return;
    }

    this.saving.set(true);
    try {
      await this.service.scheduleInterview({
        applicationId: this.form.applicationId,
        round: this.form.round.trim(),
        date: this.form.date,
        time: this.form.time.trim(),
        mode: this.form.mode,
        meetingLink: this.form.meetingLink.trim() || undefined,
        venue: this.form.venue.trim() || undefined
      });
      this.showModal.set(false);
      this.toast.success('Interview scheduled successfully!');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to schedule interview');
    } finally {
      this.saving.set(false);
    }
  }

  async markStatus(id: string, status: Interview['status']): Promise<void> {
    try {
      await this.service.updateInterview(id, { status });
      this.toast.success(`Interview marked as ${status}`);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to update interview');
    }
  }
}
