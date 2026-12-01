import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ApplicationsService } from './applications.service';
import { StatusBadgePipe } from '../../../shared/pipes/status-badge.pipe';
import { Application } from '../../../core/models';

@Component({
  selector: 'app-applications',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, LucideAngularModule, StatusBadgePipe],
  template: `
    <div class="max-w-6xl mx-auto space-y-5 animate-in fade-in duration-200">
      <div>
        <h2 class="page-title">My Applications</h2>
        <p class="text-slate-500 text-sm mt-1">Track all your placement applications and monitor real-time review progress.</p>
      </div>

      <!-- Stat Cards -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold font-heading text-slate-900">{{ counts().total }}</p>
          <p class="text-xs text-slate-500 mt-1">Total Applications</p>
        </div>
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold font-heading text-amber-600">{{ counts().underReview }}</p>
          <p class="text-xs text-slate-500 mt-1">Under Review</p>
        </div>
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold font-heading text-indigo-600">{{ counts().shortlisted }}</p>
          <p class="text-xs text-slate-500 mt-1">Shortlisted</p>
        </div>
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold font-heading text-green-600">{{ counts().selected }}</p>
          <p class="text-xs text-slate-500 mt-1">Selected</p>
        </div>
      </div>

      <!-- Search & Filters -->
      <div class="card p-4 flex flex-col sm:flex-row gap-3">
        <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex-1 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
          <lucide-icon name="search" [size]="15" class="text-slate-400"></lucide-icon>
          <input
            type="text"
            placeholder="Search by company or role..."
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

        <select
          [ngModel]="appsService.sortBy()"
          (ngModelChange)="appsService.sortBy.set($event)"
          class="input w-auto text-sm">
          <option value="date_desc">Newest First</option>
          <option value="date_asc">Oldest First</option>
          <option value="company">Company A–Z</option>
        </select>
      </div>

      <!-- Applications Table -->
      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-slate-50 border-b border-slate-100">
              <tr>
                <th class="table-th">Company</th>
                <th class="table-th hidden sm:table-cell">Job Role</th>
                <th class="table-th hidden md:table-cell">Applied</th>
                <th class="table-th">Status</th>
                <th class="table-th hidden lg:table-cell">Last Updated</th>
                <th class="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50">
              @if (appsService.loading()) {
                <tr>
                  <td colspan="6" class="py-12 text-center">
                    <lucide-icon name="loader" [size]="28" class="text-indigo-600 animate-spin mx-auto mb-2"></lucide-icon>
                    <p class="text-sm text-slate-400">Loading your applications...</p>
                  </td>
                </tr>
              } @else if (appsService.error()) {
                <tr>
                  <td colspan="6" class="py-12 text-center space-y-2">
                    <p class="text-sm text-red-600 font-medium">{{ appsService.error() }}</p>
                    <button type="button" (click)="reload()" class="btn-primary text-xs py-1.5 px-4">Retry</button>
                  </td>
                </tr>
              } @else if (filteredApps().length === 0) {
                <tr>
                  <td colspan="6" class="py-12 text-center">
                    <lucide-icon name="file-text" [size]="32" class="text-slate-300 mx-auto mb-2"></lucide-icon>
                    <p class="text-sm text-slate-400">No applications match your filter</p>
                  </td>
                </tr>
              } @else {
                @for (app of filteredApps(); track app.id) {
                  <tr class="hover:bg-slate-50/50 transition-colors">
                    <td class="table-td font-medium text-slate-900">{{ app.companyName }}</td>
                    <td class="table-td hidden sm:table-cell text-slate-600 max-w-32 truncate">{{ app.jobTitle }}</td>
                    <td class="table-td hidden md:table-cell text-slate-500">{{ app.appliedDate | date:'mediumDate' }}</td>
                    <td class="table-td">
                      <span [ngClass]="app.status | statusBadge">{{ app.status }}</span>
                    </td>
                    <td class="table-td hidden lg:table-cell text-slate-400 text-xs">{{ app.lastUpdated | date:'mediumDate' }}</td>
                    <td class="table-td text-right">
                      <button
                        type="button"
                        (click)="appsService.selectApp(app)"
                        class="btn-ghost text-xs py-1 px-2.5 text-indigo-600 hover:text-indigo-800 font-medium">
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

      <!-- Detail Timeline Modal -->
      @if (selectedApp(); as app) {
        <div
          class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          (click)="onBackdropClick($event)">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div class="flex items-center justify-between mb-5">
              <div>
                <h3 class="font-bold text-slate-900 font-heading text-lg">{{ app.companyName }}</h3>
                <p class="text-sm text-slate-500">{{ app.jobTitle }}</p>
              </div>
              <button
                type="button"
                (click)="appsService.selectApp(null)"
                class="text-slate-400 hover:text-slate-600 transition-colors">
                <lucide-icon name="x" [size]="18"></lucide-icon>
              </button>
            </div>

            <div class="flex items-center gap-3 mb-5 p-3 bg-slate-50 rounded-xl">
              <span [ngClass]="app.status | statusBadge">{{ app.status }}</span>
              <span class="text-xs text-slate-500">Applied on {{ app.appliedDate | date:'mediumDate' }}</span>
            </div>

            @if (app.notes) {
              <div class="bg-amber-50 border border-amber-100 rounded-lg p-3 mb-5">
                <p class="text-xs font-medium text-amber-800">Recruiter Note</p>
                <p class="text-xs text-amber-700 mt-0.5">{{ app.notes }}</p>
              </div>
            }

            <h4 class="font-semibold text-slate-900 text-sm mb-4">Application Timeline</h4>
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
                      <div
                        class="w-0.5 flex-1 mt-1 min-h-[24px]"
                        [ngClass]="step.status === 'completed' ? 'bg-green-200' : 'bg-slate-200'">
                      </div>
                    }
                  </div>
                  <div class="pb-4">
                    <p
                      class="text-sm font-medium"
                      [ngClass]="step.status === 'pending' ? 'text-slate-400' : 'text-slate-900'">
                      {{ step.stage }}
                    </p>
                    @if (step.date) {
                      <p class="text-xs text-slate-400 mt-0.5">{{ step.date | date:'mediumDate' }}</p>
                    }
                    @if (!step.date && step.status === 'current') {
                      <p class="text-xs text-indigo-500 mt-0.5 font-medium">In progress</p>
                    }
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class ApplicationsComponent implements OnInit {
  appsService = inject(ApplicationsService);

  readonly filteredApps = this.appsService.filteredApplications;
  readonly counts = this.appsService.counts;
  readonly selectedApp = this.appsService.selectedApp;

  ngOnInit(): void {
    this.reload();
  }

  async reload(): Promise<void> {
    try {
      await this.appsService.loadMyApplications();
    } catch {
      // Handled via appsService.error()
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.appsService.selectApp(null);
    }
  }
}
