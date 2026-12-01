import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { PlacementDrivesService } from './placement-drives.service';
import { ProfileService } from '../profile/profile.service';
import { LpaPipe } from '../../../shared/pipes/lpa.pipe';
import { ToastService } from '../../../core/services/toast.service';
import { PlacementDrive } from '../../../core/models';

@Component({
  selector: 'app-placement-drives',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, DatePipe, LucideAngularModule, LpaPipe],
  template: `
    <div class="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200">
      <!-- Page Header -->
      <div class="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 class="page-title">Explore Placement Opportunities</h2>
          <p class="text-slate-500 text-sm mt-1">Discover campus placement drives and internships from top recruiting companies.</p>
        </div>
      </div>

      <!-- Filters Toolbar -->
      <div class="card p-4 space-y-3">
        <div class="flex flex-col md:flex-row gap-3">
          <!-- Search Input -->
          <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex-1 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
            <lucide-icon name="search" [size]="15" class="text-slate-400"></lucide-icon>
            <input
              type="text"
              placeholder="Search by job title or company..."
              [ngModel]="drivesService.search()"
              (ngModelChange)="drivesService.search.set($event)"
              class="bg-transparent text-sm placeholder-slate-400 outline-none flex-1 text-slate-800"
            />
          </div>

          <!-- Department Filter -->
          <select
            [ngModel]="drivesService.departmentFilter()"
            (ngModelChange)="drivesService.departmentFilter.set($event)"
            class="input text-sm w-auto">
            @for (dept of departments; track dept) {
              <option [value]="dept">{{ dept }}</option>
            }
          </select>

          <!-- Job Type Filter -->
          <select
            [ngModel]="drivesService.typeFilter()"
            (ngModelChange)="drivesService.typeFilter.set($event)"
            class="input text-sm w-auto">
            @for (type of jobTypes; track type) {
              <option [value]="type">{{ type }}</option>
            }
          </select>

          <!-- Sort Filter -->
          <select
            [ngModel]="drivesService.sortBy()"
            (ngModelChange)="drivesService.sortBy.set($event)"
            class="input text-sm w-auto">
            @for (opt of sortOptions; track opt.value) {
              <option [value]="opt.value">{{ opt.label }}</option>
            }
          </select>

          <!-- Filter Toggle Button -->
          <button
            type="button"
            (click)="showMoreFilters = !showMoreFilters"
            class="btn-secondary text-xs gap-1.5 px-3 py-2">
            <lucide-icon name="filter" [size]="14"></lucide-icon>
            <span>Filters</span>
          </button>
        </div>

        <!-- Expandable Filters -->
        @if (showMoreFilters) {
          <div class="pt-3 border-t border-slate-100 flex items-center gap-4 flex-wrap animate-in slide-in-from-top-2 duration-150">
            <div class="flex items-center gap-2">
              <label class="text-xs font-medium text-slate-600">Min. CGPA:</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="10"
                placeholder="e.g. 7.5"
                [ngModel]="drivesService.minCgpa()"
                (ngModelChange)="drivesService.minCgpa.set($event)"
                class="input text-xs py-1 px-2.5 w-24"
              />
            </div>

            <button
              type="button"
              (click)="resetFilters()"
              class="text-xs text-indigo-600 hover:text-indigo-800 font-medium">
              Clear all filters
            </button>
          </div>
        }
      </div>

      <!-- Result Count -->
      <div class="flex items-center justify-between text-xs text-slate-500">
        <p>Showing <span class="font-semibold text-slate-800">{{ filteredDrives().length }}</span> opportunities</p>
      </div>

      <!-- Drives Grid -->
      @if (drivesService.loading()) {
        <div class="card p-12 text-center space-y-3">
          <lucide-icon name="loader" [size]="28" class="animate-spin text-indigo-600 mx-auto"></lucide-icon>
          <p class="text-sm text-slate-500">Loading placement drives...</p>
        </div>
      } @else if (drivesService.error()) {
        <div class="card p-8 text-center space-y-3 border-red-200 bg-red-50/40">
          <lucide-icon name="alert-circle" [size]="28" class="text-red-500 mx-auto"></lucide-icon>
          <p class="text-sm font-medium text-red-700">{{ drivesService.error() }}</p>
          <button type="button" (click)="reload()" class="btn-primary text-xs py-1.5 px-4">
            Retry
          </button>
        </div>
      } @else if (filteredDrives().length === 0) {
        <div class="card p-12 text-center">
          <lucide-icon name="briefcase" [size]="40" class="text-slate-300 mx-auto mb-3"></lucide-icon>
          <h3 class="font-bold text-slate-800 text-base">No placement drives found</h3>
          <p class="text-sm text-slate-500 mt-1">Try adjusting your keywords, department, or minimum CGPA filters.</p>
          <button (click)="resetFilters()" class="btn-secondary text-xs mt-4 mx-auto">
            Reset Filters
          </button>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          @for (drive of filteredDrives(); track drive.id) {
            @let days = drivesService.daysUntil(drive.applicationDeadline);
            @let isUrgent = days <= 5;
            <div class="card p-5 hover:shadow-card-hover transition-all duration-200 flex flex-col group justify-between">
              
              <div>
                <!-- Top: Company Logo + Title + Bookmark -->
                <div class="flex items-start justify-between gap-3 mb-3">
                  <div class="flex items-start gap-3">
                    <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-100 to-slate-50 border border-slate-200 flex items-center justify-center font-bold text-slate-700 flex-shrink-0 text-sm">
                      {{ drive.company.logo }}
                    </div>
                    <div>
                      <h3 class="font-semibold text-slate-900 text-sm leading-tight group-hover:text-indigo-600 transition-colors">
                        {{ drive.jobTitle }}
                      </h3>
                      <p class="text-xs text-slate-500 mt-0.5">{{ drive.company.name }}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    (click)="toggleBookmark(drive)"
                    class="text-slate-400 hover:text-indigo-600 transition-colors mt-0.5 p-1 rounded-md hover:bg-slate-50"
                    [title]="drive.isBookmarked ? 'Remove bookmark' : 'Bookmark this opportunity'">
                    <lucide-icon
                      [name]="drive.isBookmarked ? 'bookmark-check' : 'bookmark'"
                      [size]="18"
                      [class]="drive.isBookmarked ? 'text-indigo-600' : ''">
                    </lucide-icon>
                  </button>
                </div>

                <!-- Description -->
                <p class="text-xs text-slate-600 leading-relaxed line-clamp-2 mb-3">
                  {{ drive.jobDescription }}
                </p>

                <!-- Location & Openings -->
                <div class="grid grid-cols-2 gap-2 mb-3">
                  <div class="flex items-center gap-1.5 text-xs text-slate-500">
                    <lucide-icon name="map-pin" [size]="11" class="flex-shrink-0"></lucide-icon>
                    <span class="truncate">{{ drive.location }}</span>
                  </div>
                  <div class="flex items-center gap-1.5 text-xs text-slate-500">
                    <lucide-icon name="users" [size]="11" class="flex-shrink-0"></lucide-icon>
                    <span>{{ drive.openings }} openings</span>
                  </div>
                </div>

                <!-- Badges -->
                <div class="flex flex-wrap gap-1.5 mb-4">
                  <span class="badge badge-slate">{{ drive.jobType }}</span>
                  <span class="badge badge-slate">CGPA {{ drive.minCgpa }}+</span>
                  @for (skill of drive.requiredSkills.slice(0, 2); track skill) {
                    <span class="badge badge-purple">{{ skill }}</span>
                  }
                </div>
              </div>

              <!-- Bottom: Package & Actions -->
              <div class="pt-3 border-t border-slate-100">
                <div class="flex items-center justify-between mb-3">
                  <div>
                    <span class="text-lg font-bold text-indigo-700 font-heading">
                      {{ drive.ctc | lpa }}
                    </span>
                    <div 
                      class="flex items-center gap-1 text-xs mt-0.5"
                      [ngClass]="isUrgent ? 'text-red-600 font-medium' : 'text-amber-600'">
                      <lucide-icon name="clock" [size]="10"></lucide-icon>
                      <span>Deadline: {{ drive.applicationDeadline | date:'mediumDate' }}</span>
                      @if (isUrgent) {
                        <span class="font-bold">({{ days }}d left!)</span>
                      }
                    </div>
                  </div>
                </div>

                <div class="flex gap-2">
                  <a
                    [routerLink]="['/student/placement-drives', drive.id]"
                    class="btn-secondary text-xs py-1.5 px-3 flex-1 justify-center no-underline">
                    Details
                  </a>
                  @if (drive.hasApplied) {
                    <span class="badge badge-success text-xs py-1.5 px-3 flex-1 justify-center">
                      Applied
                    </span>
                  } @else {
                    <button
                      type="button"
                      (click)="apply(drive)"
                      [disabled]="drivesService.applyingDriveId() === drive.id"
                      class="btn-primary text-xs py-1.5 px-3 flex-1 justify-center disabled:opacity-60">
                      {{ drivesService.applyingDriveId() === drive.id ? 'Applying...' : 'Apply Now' }}
                    </button>
                  }
                </div>
              </div>

            </div>
          }
        </div>
      }
    </div>
  `
})
export class PlacementDrivesComponent implements OnInit {
  drivesService = inject(PlacementDrivesService);
  private profileService = inject(ProfileService);
  private toast = inject(ToastService);

  readonly filteredDrives = this.drivesService.filteredDrives;

  showMoreFilters = false;

  readonly departments = [
    'All Departments',
    'Computer Science',
    'Information Technology',
    'Electronics',
    'Mechanical',
    'Civil'
  ];

  readonly jobTypes = [
    'All Types',
    'Full-time',
    'Internship',
    'Part-time'
  ];

  readonly sortOptions = [
    { label: 'Newest First', value: 'newest' },
    { label: 'Deadline (Earliest)', value: 'deadline' },
    { label: 'Package (High to Low)', value: 'package_desc' },
    { label: 'Package (Low to High)', value: 'package_asc' }
  ];

  ngOnInit(): void {
    this.reload();
  }

  async reload(): Promise<void> {
    try {
      await Promise.all([
        this.drivesService.loadDrives(true),
        !this.profileService.student().id ? this.profileService.loadProfile().catch(() => {}) : Promise.resolve()
      ]);
    } catch {
      // Handled via drivesService.error()
    }
  }

  async toggleBookmark(drive: PlacementDrive): Promise<void> {
    try {
      const isSaved = await this.drivesService.toggleBookmark(drive.id);
      this.toast.success(isSaved ? 'Saved to bookmarks' : 'Removed from saved');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to update bookmark');
    }
  }

  async apply(drive: PlacementDrive): Promise<void> {
    const check = this.drivesService.checkEligibility(drive);
    if (!check.eligible) {
      this.toast.error(check.reasons[0], 'Not Eligible');
      return;
    }

    try {
      await this.drivesService.applyToDrive(drive.id);
      this.toast.success(`Application submitted to ${drive.company.name}!`);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to submit application');
    }
  }

  resetFilters(): void {
    this.drivesService.search.set('');
    this.drivesService.departmentFilter.set('All Departments');
    this.drivesService.typeFilter.set('All Types');
    this.drivesService.minCgpa.set('');
    this.drivesService.sortBy.set('newest');
    this.showMoreFilters = false;
  }
}
