import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AdminApplicationsService, AdminApplicationItem } from './admin-applications.service';
import { ApplicationStatus } from '../../../core/models';
import { StatusBadgePipe } from '../../../shared/pipes/status-badge.pipe';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-applications',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, LucideAngularModule, StatusBadgePipe],
  template: `
    <div class="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200">
      <div>
        <h2 class="page-title">Application Management</h2>
        <p class="text-slate-500 text-sm mt-1">Review, evaluate, and manage student applications across all active campus drives.</p>
      </div>

      <!-- Status Metric Buttons -->
      <div class="grid grid-cols-3 md:grid-cols-7 gap-2.5">
        <button
          type="button"
          (click)="appsService.statusFilter.set('All')"
          class="card p-3 text-center transition-all cursor-pointer hover:border-indigo-300"
          [ngClass]="statusFilter() === 'All' ? 'border-indigo-400 bg-indigo-50/60 shadow-sm' : ''">
          <p class="text-lg font-bold font-heading" [ngClass]="statusFilter() === 'All' ? 'text-indigo-700' : 'text-slate-900'">
            {{ applications().length }}
          </p>
          <p class="text-xs text-slate-500 mt-0.5 leading-tight">All</p>
        </button>

        @for (s of appsService.statuses; track s) {
          <button
            type="button"
            (click)="appsService.statusFilter.set(s)"
            class="card p-3 text-center transition-all cursor-pointer hover:border-indigo-300"
            [ngClass]="statusFilter() === s ? 'border-indigo-400 bg-indigo-50/60 shadow-sm' : ''">
            <p class="text-lg font-bold font-heading" [ngClass]="statusFilter() === s ? 'text-indigo-700' : 'text-slate-900'">
              {{ countByStatus(s) }}
            </p>
            <p class="text-xs text-slate-500 mt-0.5 leading-tight truncate" [title]="s">{{ s }}</p>
          </button>
        }
      </div>

      <!-- Bulk Actions Bar -->
      @if (bulkSelected().length > 0) {
        <div class="card p-4 border-indigo-200 bg-indigo-50/50 flex items-center justify-between gap-3 flex-wrap animate-in slide-in-from-top-2 duration-150">
          <div class="flex items-center gap-3">
            <span class="text-sm font-semibold text-indigo-900">
              {{ bulkSelected().length }} application{{ bulkSelected().length > 1 ? 's' : '' }} selected
            </span>
            <div class="flex items-center gap-2">
              <select
                [ngModel]="appsService.bulkStatus()"
                (ngModelChange)="appsService.bulkStatus.set($event)"
                class="input text-xs py-1.5 w-auto">
                @for (s of appsService.statuses; track s) {
                  <option [value]="s">{{ s }}</option>
                }
              </select>
              <button
                type="button"
                (click)="applyBulkUpdate()"
                [disabled]="appsService.updating()"
                class="btn-primary text-xs py-1.5 gap-1 shadow-sm">
                @if (appsService.updating()) {
                  <lucide-icon name="loader" [size]="12" class="animate-spin"></lucide-icon>
                  <span>Updating...</span>
                } @else {
                  <lucide-icon name="check-circle" [size]="12"></lucide-icon>
                  <span>Update Selected</span>
                }
              </button>
            </div>
          </div>
          <button
            type="button"
            (click)="appsService.clearBulk()"
            class="btn-ghost text-xs text-slate-500 hover:text-slate-800">
            Deselect All
          </button>
        </div>
      }

      <!-- Search & Filters -->
      <div class="card p-4 flex flex-col sm:flex-row gap-3">
        <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex-1 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
          <lucide-icon name="search" [size]="15" class="text-slate-400"></lucide-icon>
          <input
            type="text"
            placeholder="Search by student name, company, or role..."
            [ngModel]="appsService.search()"
            (ngModelChange)="appsService.search.set($event)"
            class="bg-transparent text-sm placeholder-slate-400 outline-none flex-1 text-slate-800"
          />
        </div>

        <select
          [ngModel]="appsService.statusFilter()"
          (ngModelChange)="appsService.statusFilter.set($event)"
          class="input w-auto text-sm">
          <option value="All">All Statuses</option>
          @for (s of appsService.statuses; track s) {
            <option [value]="s">{{ s }}</option>
          }
        </select>
      </div>

      <!-- Table -->
      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-slate-50 border-b border-slate-100">
              <tr>
                <th class="table-th w-10 text-center">
                  <input
                    type="checkbox"
                    [checked]="isAllSelected()"
                    (change)="appsService.toggleAllBulk()"
                    class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
                <th class="table-th">Student</th>
                <th class="table-th">Company & Role</th>
                <th class="table-th hidden md:table-cell">Applied</th>
                <th class="table-th">Status</th>
                <th class="table-th hidden lg:table-cell">Last Updated</th>
                <th class="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50">
              @if (filtered().length === 0) {
                <tr>
                  <td colspan="7" class="py-12 text-center text-sm text-slate-400">No applications match your filter</td>
                </tr>
              } @else {
                @for (app of filtered(); track app.id) {
                  <tr class="hover:bg-slate-50/50 transition-colors">
                    <!-- Checkbox -->
                    <td class="table-td text-center">
                      <input
                        type="checkbox"
                        [checked]="bulkSelected().includes(app.id)"
                        (change)="appsService.toggleBulk(app.id)"
                        class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </td>

                    <!-- Student info -->
                    <td class="table-td">
                      <div class="flex items-center gap-2.5">
                        <div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-700 flex-shrink-0">
                          {{ app.student ? app.student.name[0] : 'S' }}
                        </div>
                        <div>
                          <p class="text-sm font-medium text-slate-900">{{ app.student?.name || 'Student #' + app.studentId }}</p>
                          <p class="text-xs text-slate-400">{{ app.student?.studentId || 'ID Pending' }}</p>
                        </div>
                      </div>
                    </td>

                    <!-- Company & Role -->
                    <td class="table-td">
                      <p class="text-sm font-medium text-slate-900">{{ app.companyName }}</p>
                      <p class="text-xs text-slate-500">{{ app.jobTitle }}</p>
                    </td>

                    <!-- Applied Date -->
                    <td class="table-td hidden md:table-cell text-slate-500 text-xs">
                      {{ app.appliedDate | date:'mediumDate' }}
                    </td>

                    <!-- Status update dropdown -->
                    <td class="table-td">
                      <select
                        [ngModel]="app.status"
                        (ngModelChange)="updateStatus(app.id, $event)"
                        class="text-xs font-medium py-1 px-2 rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer">
                        @for (s of appsService.statuses; track s) {
                          <option [value]="s">{{ s }}</option>
                        }
                      </select>
                    </td>

                    <!-- Last Updated -->
                    <td class="table-td hidden lg:table-cell text-slate-400 text-xs">
                      {{ app.lastUpdated | date:'mediumDate' }}
                    </td>

                    <!-- Actions -->
                    <td class="table-td text-right">
                      <button
                        type="button"
                        (click)="viewApp.set(app)"
                        class="btn-ghost text-xs py-1 px-2.5 text-indigo-600 hover:text-indigo-800">
                        View
                      </button>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Application Details Modal -->
      @if (viewApp(); as app) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" (click)="onBackdropClick($event)">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div class="flex items-center justify-between mb-5">
              <div>
                <h3 class="font-bold text-slate-900 font-heading text-lg">{{ app.companyName }}</h3>
                <p class="text-sm text-slate-500">{{ app.jobTitle }}</p>
              </div>
              <button type="button" (click)="viewApp.set(null)" class="text-slate-400 hover:text-slate-600">
                <lucide-icon name="x" [size]="18"></lucide-icon>
              </button>
            </div>

            <!-- Student Summary -->
            @if (app.student; as s) {
              <div class="p-3.5 bg-slate-50 rounded-xl mb-4 border border-slate-100 flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center font-bold text-indigo-700 text-sm flex-shrink-0">
                  {{ s.name[0] }}
                </div>
                <div>
                  <p class="font-semibold text-slate-900 text-sm">{{ s.name }} ({{ s.studentId }})</p>
                  <p class="text-xs text-slate-500">{{ s.department }} · CGPA: {{ s.cgpa }} / 10</p>
                </div>
              </div>
            }

            <div class="flex items-center gap-3 mb-5 p-3 bg-slate-50 rounded-xl">
              <span [ngClass]="app.status | statusBadge">{{ app.status }}</span>
              <span class="text-xs text-slate-500">Applied on {{ app.appliedDate | date:'mediumDate' }}</span>
            </div>

            @if (app.notes) {
              <div class="bg-amber-50 border border-amber-100 rounded-lg p-3 mb-5">
                <p class="text-xs font-medium text-amber-800">Recruiter Notes</p>
                <p class="text-xs text-amber-700 mt-0.5">{{ app.notes }}</p>
              </div>
            }

            <h4 class="font-semibold text-slate-900 text-sm mb-3">Application Timeline</h4>
            <div class="space-y-1">
              @for (step of app.timeline; track step.stage; let last = $last) {
                <div class="flex gap-3">
                  <div class="flex flex-col items-center">
                    <div
                      class="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                      [ngClass]="step.status === 'completed' ? 'bg-green-500 text-white' : step.status === 'current' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-400'">
                      @if (step.status === 'completed') {
                        <lucide-icon name="check-circle" [size]="12"></lucide-icon>
                      } @else if (step.status === 'current') {
                        <lucide-icon name="clock" [size]="11"></lucide-icon>
                      } @else {
                        <lucide-icon name="circle" [size]="10"></lucide-icon>
                      }
                    </div>
                    @if (!last) {
                      <div class="w-0.5 flex-1 mt-1 min-h-[20px]" [ngClass]="step.status === 'completed' ? 'bg-green-200' : 'bg-slate-200'"></div>
                    }
                  </div>
                  <div class="pb-3">
                    <p class="text-sm font-medium" [ngClass]="step.status === 'pending' ? 'text-slate-400' : 'text-slate-900'">
                      {{ step.stage }}
                    </p>
                    @if (step.date) {
                      <p class="text-xs text-slate-400 mt-0.5">{{ step.date | date:'mediumDate' }}</p>
                    }
                  </div>
                </div>
              }
            </div>

            <div class="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button type="button" (click)="viewApp.set(null)" class="btn-secondary text-xs py-1.5 px-4">
                Close
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminApplicationsComponent implements OnInit {
  appsService = inject(AdminApplicationsService);
  private toast = inject(ToastService);

  readonly applications = this.appsService.applications;
  readonly filtered = this.appsService.filteredApplications;
  readonly statusFilter = this.appsService.statusFilter;
  readonly bulkSelected = this.appsService.bulkSelected;

  viewApp = signal<AdminApplicationItem | null>(null);

  ngOnInit(): void {
    this.appsService.loadApplications().catch(() => {});
  }

  countByStatus(status: ApplicationStatus): number {
    return this.applications().filter(a => a.status === status).length;
  }

  isAllSelected(): boolean {
    const f = this.filtered();
    return f.length > 0 && this.bulkSelected().length === f.length;
  }

  async updateStatus(id: string, newStatus: ApplicationStatus): Promise<void> {
    try {
      await this.appsService.updateStatus(id, newStatus);
      this.toast.success(`Application updated to ${newStatus}`);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to update application status');
    }
  }

  async applyBulkUpdate(): Promise<void> {
    try {
      const count = await this.appsService.bulkUpdate();
      if (count > 0) {
        this.toast.success(`Updated ${count} applications successfully!`);
      }
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to bulk update applications');
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.viewApp.set(null);
    }
  }
}
