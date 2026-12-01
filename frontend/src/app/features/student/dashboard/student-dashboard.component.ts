import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { StudentDashboardService } from './student-dashboard.service';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { LpaPipe } from '../../../shared/pipes/lpa.pipe';
import { StatusBadgePipe } from '../../../shared/pipes/status-badge.pipe';
import { ToastService } from '../../../core/services/toast.service';
import { PlacementDrive } from '../../../core/models';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    RouterLink,
    StatCardComponent,
    LpaPipe,
    StatusBadgePipe,
    LucideAngularModule
  ],
  template: `
    <div class="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-200">
      
      <!-- Loading State Skeleton -->
      @if (dashboardService.isLoading()) {
        <div class="space-y-6">
          <div class="h-12 bg-slate-200 rounded-lg animate-pulse w-1/3"></div>
          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            @for (i of [1, 2, 3, 4]; track i) {
              <div class="h-28 bg-slate-200 rounded-xl animate-pulse"></div>
            }
          </div>
          <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div class="xl:col-span-2 space-y-6">
              <div class="h-40 bg-slate-200 rounded-xl animate-pulse"></div>
              <div class="h-80 bg-slate-200 rounded-xl animate-pulse"></div>
            </div>
            <div class="space-y-6">
              <div class="h-64 bg-slate-200 rounded-xl animate-pulse"></div>
              <div class="h-64 bg-slate-200 rounded-xl animate-pulse"></div>
            </div>
          </div>
        </div>
      } @else if (dashboardService.errorMessage()) {
        <!-- Error State -->
        <div class="card p-8 text-center bg-red-50/50 border-red-200">
          <div class="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <lucide-icon name="alert-circle" [size]="24"></lucide-icon>
          </div>
          <h3 class="font-bold text-slate-900 text-base">Failed to load dashboard data</h3>
          <p class="text-sm text-slate-500 mt-1 mb-4">{{ dashboardService.errorMessage() }}</p>
          <button (click)="reload()" class="btn-primary text-xs mx-auto">
            Retry Connection
          </button>
        </div>
      } @else {
        <!-- Main Dashboard View -->

        <!-- 1. Welcome Section -->
        <div class="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h2 class="text-xl font-bold text-slate-900 font-heading">
              {{ getGreeting() }}, {{ student().name.split(' ')[0] }}! 👋
            </h2>
            <p class="text-sm text-slate-500 mt-0.5">
              Here's what's happening with your placement journey · {{ getTodayFormatted() }}
            </p>
          </div>
          @if (unreadCount() > 0) {
            <a 
              routerLink="/student/notifications" 
              class="flex items-center gap-2 bg-indigo-50 border border-indigo-100 text-indigo-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-indigo-100 transition-colors no-underline">
              <lucide-icon name="bell" [size]="15"></lucide-icon>
              <span>{{ unreadCount() }} new notification{{ unreadCount() > 1 ? 's' : '' }}</span>
            </a>
          }
        </div>

        <!-- 2. Four Statistics Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <app-stat-card 
            title="Available Opportunities" 
            [value]="stats().availableOpportunities" 
            desc="Active placement drives" 
            bg="bg-indigo-50">
            <lucide-icon icon name="briefcase" [size]="20" class="text-indigo-600"></lucide-icon>
          </app-stat-card>

          <app-stat-card 
            title="Applications Submitted" 
            [value]="stats().applicationsSubmitted" 
            desc="Total applications sent" 
            bg="bg-blue-50">
            <lucide-icon icon name="file-text" [size]="20" class="text-blue-600"></lucide-icon>
          </app-stat-card>

          <app-stat-card 
            title="Shortlisted" 
            [value]="stats().shortlisted" 
            desc="Under shortlist / interview" 
            bg="bg-green-50">
            <lucide-icon icon name="check-circle" [size]="20" class="text-green-600"></lucide-icon>
          </app-stat-card>

          <app-stat-card 
            title="Upcoming Interviews" 
            [value]="stats().upcomingInterviews" 
            desc="Scheduled this month" 
            bg="bg-amber-50">
            <lucide-icon icon name="calendar" [size]="20" class="text-amber-600"></lucide-icon>
          </app-stat-card>
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <!-- Left Column (Span 2) -->
          <div class="xl:col-span-2 space-y-6">

            <!-- 3. Profile Completion Card -->
            <div class="card p-5">
              <div class="flex items-center justify-between mb-4">
                <h3 class="section-title">Profile Completion</h3>
                <a routerLink="/student/profile" class="btn-secondary text-xs py-1.5 px-3 no-underline">
                  Complete Profile
                </a>
              </div>
              <div class="flex items-center gap-4">
                <div class="relative w-16 h-16 flex-shrink-0">
                  <svg class="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#E2E8F0" stroke-width="3" />
                    <circle 
                      cx="18" 
                      cy="18" 
                      r="15.9" 
                      fill="none" 
                      stroke="#4F46E5" 
                      stroke-width="3"
                      [attr.stroke-dasharray]="student().profileCompletion + ' ' + (100 - student().profileCompletion)"
                      stroke-linecap="round" />
                  </svg>
                  <span class="absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-900">
                    {{ student().profileCompletion }}%
                  </span>
                </div>
                <div class="flex-1">
                  <div class="w-full bg-slate-100 rounded-full h-2 mb-2">
                    <div 
                      class="bg-indigo-600 h-2 rounded-full transition-all duration-300" 
                      [style.width.%]="student().profileCompletion">
                    </div>
                  </div>
                  <p class="text-sm text-slate-700 font-medium">
                    {{ student().profileCompletion }}% complete — {{ 100 - student().profileCompletion }}% remaining
                  </p>
                  
                  <!-- 4. Missing Profile Information Checklist -->
                  <div class="flex flex-wrap gap-2 mt-2">
                    @for (item of missingProfileItems(); track item) {
                      <span class="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                        <lucide-icon name="alert-circle" [size]="10"></lucide-icon> {{ item }}
                      </span>
                    }
                  </div>
                </div>
              </div>
            </div>

            <!-- 5. Recommended Placement Drives -->
            <div class="card overflow-hidden">
              <div class="flex items-center justify-between p-5 border-b border-slate-100">
                <h3 class="section-title">Recommended Opportunities</h3>
                <a routerLink="/student/placement-drives" class="text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1 no-underline">
                  <span>View all</span>
                  <lucide-icon name="arrow-right" [size]="14"></lucide-icon>
                </a>
              </div>
              <div class="divide-y divide-slate-50">
                @for (drive of recommendedDrives(); track drive.id) {
                  @let days = dashboardService.daysUntil(drive.applicationDeadline);
                  @let isUrgent = days <= 5;
                  <div class="p-4 hover:bg-slate-50/80 transition-colors">
                    <div class="flex items-start gap-3">
                      <!-- Company Logo -->
                      <div class="w-10 h-10 rounded-lg bg-gradient-to-br from-slate-100 to-slate-50 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-sm flex-shrink-0">
                        {{ drive.company.logo }}
                      </div>
                      
                      <div class="flex-1 min-w-0">
                        <div class="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <p class="font-semibold text-sm text-slate-900">{{ drive.jobTitle }}</p>
                            <p class="text-xs text-slate-500">{{ drive.company.name }} · {{ drive.location }}</p>
                          </div>
                          <span class="font-bold text-indigo-700 text-sm flex-shrink-0">
                            {{ drive.ctc | lpa }}
                          </span>
                        </div>

                        <div class="flex flex-wrap gap-1.5 mt-2">
                          <span class="badge badge-slate">{{ drive.jobType }}</span>
                          <span class="badge badge-slate">CGPA {{ drive.minCgpa }}+</span>
                          <span class="badge" [ngClass]="isUrgent ? 'badge-danger' : 'badge-warning'">
                            <lucide-icon name="clock" [size]="9"></lucide-icon>
                            <span>{{ isUrgent ? (days + 'd left') : (days + ' days left') }}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div class="flex gap-2 mt-3">
                      <a 
                        [routerLink]="['/student/placement-drives', drive.id]" 
                        class="btn-secondary text-xs py-1.5 px-3 flex-1 justify-center no-underline">
                        View Details
                      </a>
                      <button 
                        type="button"
                        (click)="applyToDrive(drive)"
                        class="btn-primary text-xs py-1.5 px-3 flex-1 justify-center">
                        Apply Now
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- 6. Recent Applications Table -->
            <div class="card overflow-hidden">
              <div class="flex items-center justify-between p-5 border-b border-slate-100">
                <h3 class="section-title">Recent Applications</h3>
                <a routerLink="/student/applications" class="text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1 no-underline">
                  <span>View all</span>
                  <lucide-icon name="arrow-right" [size]="14"></lucide-icon>
                </a>
              </div>
              
              @if (recentApplications().length === 0) {
                <div class="p-8 text-center">
                  <lucide-icon name="file-text" [size]="28" class="text-slate-300 mx-auto mb-2"></lucide-icon>
                  <p class="text-sm text-slate-500">No applications submitted yet.</p>
                </div>
              } @else {
                <div class="overflow-x-auto">
                  <table class="w-full">
                    <thead class="bg-slate-50 border-b border-slate-100">
                      <tr>
                        <th class="table-th">Company</th>
                        <th class="table-th hidden sm:table-cell">Position</th>
                        <th class="table-th hidden md:table-cell">Applied</th>
                        <th class="table-th">Status</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-50">
                      @for (app of recentApplications(); track app.id) {
                        <tr class="hover:bg-slate-50/50 transition-colors">
                          <td class="table-td font-medium text-slate-900 flex items-center gap-2">
                            <lucide-icon name="building-2" [size]="14" class="text-slate-400 flex-shrink-0"></lucide-icon>
                            <span>{{ app.companyName }}</span>
                          </td>
                          <td class="table-td hidden sm:table-cell text-slate-600">{{ app.jobTitle }}</td>
                          <td class="table-td hidden md:table-cell text-slate-500">{{ app.appliedDate | date:'mediumDate' }}</td>
                          <td class="table-td">
                            <span [ngClass]="app.status | statusBadge">{{ app.status }}</span>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </div>

          <!-- Right Column -->
          <div class="space-y-6">

            <!-- 7. Upcoming Interviews Section -->
            <div class="card overflow-hidden">
              <div class="flex items-center justify-between p-4 border-b border-slate-100">
                <h3 class="section-title text-base">Upcoming Interviews</h3>
                <a routerLink="/student/interviews" class="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1 no-underline">
                  <span>View all</span>
                  <lucide-icon name="arrow-right" [size]="12"></lucide-icon>
                </a>
              </div>

              @if (upcomingInterviews().length === 0) {
                <div class="p-6 text-center">
                  <lucide-icon name="calendar" [size]="28" class="text-slate-300 mx-auto mb-2"></lucide-icon>
                  <p class="text-sm text-slate-500">No upcoming interviews</p>
                </div>
              } @else {
                <div class="divide-y divide-slate-50">
                  @for (interview of upcomingInterviews(); track interview.id) {
                    <div class="p-4">
                      <div class="flex items-center gap-2 mb-1">
                        <div class="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center text-xs font-bold text-indigo-700">
                          {{ interview.companyName[0] }}
                        </div>
                        <div>
                          <p class="text-sm font-semibold text-slate-900">{{ interview.companyName }}</p>
                          <p class="text-xs text-slate-500">{{ interview.round }}</p>
                        </div>
                      </div>

                      <div class="flex items-center gap-3 mt-2 text-xs text-slate-500">
                        <span class="flex items-center gap-1">
                          <lucide-icon name="calendar" [size]="11"></lucide-icon>
                          <span>{{ interview.date | date:'mediumDate' }}</span>
                        </span>
                        <span class="flex items-center gap-1">
                          <lucide-icon name="clock" [size]="11"></lucide-icon>
                          <span>{{ interview.time }}</span>
                        </span>
                      </div>

                      <span class="badge mt-2" [ngClass]="interview.mode === 'Online' ? 'badge-info' : 'badge-slate'">
                        {{ interview.mode }}
                      </span>

                      @if (interview.meetingLink) {
                        <a 
                          [href]="interview.meetingLink" 
                          target="_blank" 
                          rel="noreferrer"
                          class="mt-2 block text-xs text-indigo-600 hover:underline truncate">
                          Join meeting →
                        </a>
                      }
                    </div>
                  }
                </div>
              }
            </div>

            <!-- 8. Placement Department Announcements -->
            <div class="card overflow-hidden">
              <div class="flex items-center justify-between p-4 border-b border-slate-100">
                <h3 class="section-title text-base">Announcements</h3>
                <lucide-icon name="trending-up" [size]="16" class="text-slate-400"></lucide-icon>
              </div>
              <div class="divide-y divide-slate-50">
                @for (ann of announcements(); track ann.id) {
                  <div class="p-4">
                    <div class="flex items-start gap-2">
                      <span 
                        class="badge flex-shrink-0 mt-0.5"
                        [ngClass]="ann.priority === 'High' ? 'badge-danger' : ann.priority === 'Medium' ? 'badge-warning' : 'badge-slate'">
                        {{ ann.priority }}
                      </span>
                      <div>
                        <p class="text-sm font-medium text-slate-900 leading-tight">{{ ann.title }}</p>
                        <p class="text-xs text-slate-500 mt-1 line-clamp-2">{{ ann.content }}</p>
                        <p class="text-xs text-slate-400 mt-1">{{ ann.publishedAt | date:'mediumDate' }}</p>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>

          </div>
        </div>
      }
    </div>
  `
})
export class StudentDashboardComponent implements OnInit {
  dashboardService = inject(StudentDashboardService);
  private toast = inject(ToastService);

  readonly student = this.dashboardService.student;
  readonly stats = this.dashboardService.stats;
  readonly recommendedDrives = this.dashboardService.placementDrives;
  readonly recentApplications = this.dashboardService.applications;
  readonly upcomingInterviews = this.dashboardService.interviews;
  readonly announcements = this.dashboardService.announcements;
  readonly unreadCount = this.dashboardService.unreadNotificationsCount;
  readonly missingProfileItems = this.dashboardService.missingProfileItems;

  ngOnInit(): void {
    this.reload();
  }

  async reload(): Promise<void> {
    try {
      await this.dashboardService.loadDashboard();
    } catch {
      // Error state is handled via dashboardService.errorMessage()
    }
  }

  getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  getTodayFormatted(): string {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  async applyToDrive(drive: PlacementDrive): Promise<void> {
    try {
      await this.dashboardService.applyToDrive(drive.id);
      this.toast.success(`Application submitted to ${drive.company.name}!`);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to submit application');
    }
  }
}
