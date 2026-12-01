import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { PlacementDrivesService } from './placement-drives.service';
import { ProfileService } from '../profile/profile.service';
import { LpaPipe } from '../../../shared/pipes/lpa.pipe';
import { ToastService } from '../../../core/services/toast.service';
import { PlacementDrive } from '../../../core/models';

@Component({
  selector: 'app-placement-drive-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe, LucideAngularModule, LpaPipe],
  template: `
    <div class="max-w-5xl mx-auto space-y-5 animate-in fade-in duration-200">
      
      @if (loading()) {
        <div class="card p-12 text-center space-y-3">
          <lucide-icon name="loader" [size]="28" class="animate-spin text-indigo-600 mx-auto"></lucide-icon>
          <p class="text-sm text-slate-500">Loading drive details...</p>
        </div>
      } @else if (loadError()) {
        <div class="text-center py-12 card p-8 space-y-3 border-red-200 bg-red-50/40">
          <p class="text-red-700 text-sm font-medium">{{ loadError() }}</p>
          <a routerLink="/student/placement-drives" class="btn-primary inline-flex items-center gap-2 no-underline text-xs">
            <lucide-icon name="arrow-left" [size]="14"></lucide-icon> Back to drives
          </a>
        </div>
      } @else if (!drive()) {
        <!-- Drive Not Found -->
        <div class="text-center py-16 card p-8">
          <p class="text-slate-500">Placement drive not found or no longer available.</p>
          <a routerLink="/student/placement-drives" class="btn-primary mt-4 inline-flex items-center gap-2 no-underline">
            <lucide-icon name="arrow-left" [size]="14"></lucide-icon> Back to drives
          </a>
        </div>
      } @else {
        @let d = drive()!;
        @let days = drivesService.daysUntil(d.applicationDeadline);
        @let isUrgent = days <= 5;

        <!-- Back button & Header card -->
        <div>
          <button 
            type="button" 
            (click)="goBack()" 
            class="btn-ghost text-xs mb-3 -ml-1 gap-1.5 text-slate-500 hover:text-slate-800">
            <lucide-icon name="arrow-left" [size]="14"></lucide-icon> Back to drives
          </button>

          <div class="card p-6">
            <div class="flex items-start justify-between flex-wrap gap-4">
              <div class="flex items-start gap-4">
                <div class="w-16 h-16 rounded-xl bg-gradient-to-br from-slate-100 to-slate-50 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xl flex-shrink-0">
                  {{ d.company.logo }}
                </div>
                <div>
                  <h1 class="text-xl font-bold text-slate-900 font-heading">{{ d.jobTitle }}</h1>
                  <p class="text-sm text-slate-600 mt-0.5">{{ d.company.name }} · {{ d.location }}</p>
                  
                  <div class="flex flex-wrap gap-2 mt-2">
                    <span class="badge badge-slate">{{ d.jobType }}</span>
                    <span class="badge" [ngClass]="isUrgent ? 'badge-danger' : 'badge-warning'">
                      <lucide-icon name="clock" [size]="9"></lucide-icon>
                      <span>{{ days > 0 ? (days + ' days left') : 'Deadline passed' }}</span>
                    </span>
                    <span class="badge badge-info">
                      <lucide-icon name="users" [size]="9"></lucide-icon>
                      <span>{{ d.openings }} openings</span>
                    </span>
                  </div>
                </div>
              </div>

              <div class="flex flex-col items-end gap-2">
                <span class="text-2xl font-bold text-indigo-700 font-heading">
                  {{ d.ctc | lpa }}
                </span>
                <div class="flex gap-2">
                  <button 
                    type="button" 
                    (click)="toggleBookmark()" 
                    class="btn-secondary text-xs py-2 px-3 gap-1.5">
                    <lucide-icon 
                      [name]="d.isBookmarked ? 'bookmark-check' : 'bookmark'" 
                      [size]="14" 
                      [class]="d.isBookmarked ? 'text-indigo-600' : ''">
                    </lucide-icon>
                    <span>{{ d.isBookmarked ? 'Saved' : 'Save' }}</span>
                  </button>
                  @if (d.hasApplied) {
                    <span class="badge badge-success text-xs py-2 px-4">
                      Applied
                    </span>
                  } @else {
                    <button 
                      type="button" 
                      (click)="openModal()"
                      [disabled]="!eligibility().eligible"
                      class="btn-primary text-xs py-2 px-4 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed">
                      Apply Now
                    </button>
                  }
                </div>
                @if (!d.hasApplied && !eligibility().eligible) {
                  <p class="text-xs text-red-600 text-right max-w-xs">{{ eligibility().reasons[0] }}</p>
                }
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <!-- Main Content (Left 2 cols) -->
          <div class="lg:col-span-2 space-y-5">
            <!-- Job Description -->
            <div class="card p-5">
              <h2 class="font-semibold text-slate-900 mb-3 text-base">Job Description</h2>
              <p class="text-sm text-slate-600 leading-relaxed">{{ d.jobDescription }}</p>
            </div>

            <!-- Key Responsibilities -->
            <div class="card p-5">
              <h2 class="font-semibold text-slate-900 mb-3 text-base">Key Responsibilities</h2>
              <ul class="space-y-2">
                @for (resp of d.responsibilities; track resp) {
                  <li class="flex items-start gap-2 text-sm text-slate-600">
                    <lucide-icon name="check-circle" [size]="14" class="text-green-500 mt-0.5 flex-shrink-0"></lucide-icon>
                    <span>{{ resp }}</span>
                  </li>
                }
              </ul>
            </div>

            <!-- Qualifications -->
            <div class="card p-5">
              <h2 class="font-semibold text-slate-900 mb-3 text-base">Required Qualifications</h2>
              <ul class="space-y-2">
                @for (qual of d.qualifications; track qual) {
                  <li class="flex items-start gap-2 text-sm text-slate-600">
                    <div class="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 flex-shrink-0"></div>
                    <span>{{ qual }}</span>
                  </li>
                }
              </ul>
            </div>

            <!-- Selection Process -->
            <div class="card p-5">
              <h2 class="font-semibold text-slate-900 mb-4 text-base">Selection Process</h2>
              <div class="flex items-center flex-wrap gap-2">
                @for (step of d.selectionProcess; track step; let i = $index; let last = $last) {
                  <div class="flex items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2">
                    <span class="w-5 h-5 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center font-bold">
                      {{ i + 1 }}
                    </span>
                    <span class="text-xs font-medium text-indigo-700">{{ step }}</span>
                  </div>
                  @if (!last) {
                    <span class="text-slate-300 font-bold">→</span>
                  }
                }
              </div>
            </div>
          </div>

          <!-- Sidebar (Right 1 col) -->
          <div class="space-y-5">
            <!-- At a Glance -->
            <div class="card p-5">
              <h3 class="font-semibold text-slate-900 text-sm mb-3">At a Glance</h3>
              <div class="space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 text-xs text-slate-500">
                    <lucide-icon name="building-2" [size]="12"></lucide-icon> Company
                  </div>
                  <span class="text-xs font-medium text-slate-900 text-right">{{ d.company.name }}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 text-xs text-slate-500">
                    <lucide-icon name="map-pin" [size]="12"></lucide-icon> Location
                  </div>
                  <span class="text-xs font-medium text-slate-900 text-right">{{ d.location }}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 text-xs text-slate-500">
                    <lucide-icon name="briefcase" [size]="12"></lucide-icon> Job Type
                  </div>
                  <span class="text-xs font-medium text-slate-900 text-right">{{ d.jobType }}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 text-xs text-slate-500">
                    <lucide-icon name="users" [size]="12"></lucide-icon> Openings
                  </div>
                  <span class="text-xs font-medium text-slate-900 text-right">{{ d.openings }} positions</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 text-xs text-slate-500">
                    <lucide-icon name="check-circle" [size]="12"></lucide-icon> Min. CGPA
                  </div>
                  <span class="text-xs font-medium text-slate-900 text-right">{{ d.minCgpa }} / 10</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 text-xs text-slate-500">
                    <lucide-icon name="clock" [size]="12"></lucide-icon> Deadline
                  </div>
                  <span class="text-xs font-medium text-slate-900 text-right">{{ d.applicationDeadline | date:'mediumDate' }}</span>
                </div>
              </div>
            </div>

            <!-- Eligible Departments -->
            <div class="card p-5">
              <h3 class="font-semibold text-slate-900 text-sm mb-3">Eligible Departments</h3>
              <div class="flex flex-wrap gap-1.5">
                @for (dept of d.eligibleDepartments; track dept) {
                  <span class="badge badge-slate text-xs">{{ dept }}</span>
                }
              </div>
            </div>

            <!-- Required Skills -->
            <div class="card p-5">
              <h3 class="font-semibold text-slate-900 text-sm mb-3">Required Skills</h3>
              <div class="flex flex-wrap gap-1.5">
                @for (skill of d.requiredSkills; track skill) {
                  <span class="badge badge-purple">{{ skill }}</span>
                }
              </div>
            </div>

            <!-- Important Dates -->
            <div class="card p-5">
              <h3 class="font-semibold text-slate-900 text-sm mb-3 flex items-center gap-2">
                <lucide-icon name="calendar" [size]="14" class="text-indigo-600"></lucide-icon> Important Dates
              </h3>
              <div class="space-y-2">
                @for (dt of d.importantDates; track dt.event) {
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs text-slate-600">{{ dt.event }}</span>
                    <span class="text-xs font-medium text-slate-900">{{ dt.date | date:'mediumDate' }}</span>
                  </div>
                }
              </div>
            </div>

            <!-- Action Button -->
            <button 
              type="button" 
              (click)="openModal()" 
              class="btn-primary w-full justify-center py-2.5 shadow-sm">
              Apply for this Role
            </button>
          </div>
        </div>

        <!-- Application Confirmation Modal -->
        @if (showModal()) {
          <div 
            class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" 
            (click)="onBackdropClick($event)">
            <div class="bg-white rounded-2xl shadow-modal w-full max-w-md p-6 animate-in zoom-in-95 duration-150">
              <div class="flex items-center justify-between mb-5">
                <h3 class="font-bold text-slate-900 font-heading">Confirm Application</h3>
                <button 
                  type="button" 
                  (click)="closeModal()" 
                  class="text-slate-400 hover:text-slate-600 transition-colors">
                  <lucide-icon name="x" [size]="18"></lucide-icon>
                </button>
              </div>

              @if (!submitted()) {
                <div class="bg-slate-50 rounded-xl p-4 mb-5">
                  <p class="font-medium text-slate-900 text-sm">{{ d.jobTitle }}</p>
                  <p class="text-xs text-slate-500 mt-0.5">{{ d.company.name }} · {{ d.location }}</p>
                  <p class="text-indigo-700 font-bold text-sm mt-1">{{ d.ctc | lpa }}</p>
                </div>
                
                <p class="text-sm text-slate-600 mb-5 leading-relaxed">
                  By applying, you confirm that you meet the eligibility criteria (CGPA ≥ {{ d.minCgpa }}) and your resume is up to date. This action cannot be undone.
                </p>

                <div class="flex gap-3">
                  <button 
                    type="button" 
                    (click)="closeModal()" 
                    class="btn-secondary flex-1 justify-center">
                    Cancel
                  </button>
                  <button 
                    type="button" 
                    (click)="submitApplication()" 
                    [disabled]="submitting()" 
                    class="btn-primary flex-1 justify-center gap-1.5">
                    @if (submitting()) {
                      <lucide-icon name="loader" [size]="14" class="animate-spin"></lucide-icon>
                      <span>Submitting...</span>
                    } @else {
                      <span>Confirm & Apply</span>
                    }
                  </button>
                </div>
              } @else {
                <div class="text-center py-4">
                  <div class="w-14 h-14 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-3 text-green-600">
                    <lucide-icon name="check-circle" [size]="28"></lucide-icon>
                  </div>
                  <p class="font-semibold text-slate-900 text-base">Application Submitted!</p>
                  <p class="text-sm text-slate-500 mt-1">Track your progress under My Applications</p>
                </div>
              }
            </div>
          </div>
        }
      }

    </div>
  `
})
export class PlacementDriveDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  drivesService = inject(PlacementDrivesService);
  private profileService = inject(ProfileService);
  private toast = inject(ToastService);

  drive = signal<PlacementDrive | undefined>(undefined);
  loading = signal(false);
  loadError = signal<string | null>(null);
  showModal = signal(false);
  submitting = signal(false);
  submitted = signal(false);

  readonly eligibility = computed(() => {
    const d = this.drive();
    if (!d) return { eligible: false, reasons: [] };
    return this.drivesService.checkEligibility(d);
  });

  ngOnInit(): void {
    if (!this.profileService.student().id) {
      this.profileService.loadProfile().catch(() => {});
    }

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.loadDrive(id);
      }
    });
  }

  private async loadDrive(id: string): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      const d = await this.drivesService.fetchDriveById(id);
      this.drive.set(d);
    } catch (err: any) {
      this.loadError.set(err?.error?.error || 'Failed to load placement drive details');
    } finally {
      this.loading.set(false);
    }
  }

  goBack(): void {
    this.router.navigate(['/student/placement-drives']);
  }

  async toggleBookmark(): Promise<void> {
    const current = this.drive();
    if (!current) return;
    try {
      const nowSaved = await this.drivesService.toggleBookmark(current.id);
      this.drive.set({ ...current, isBookmarked: nowSaved });
      this.toast.success(nowSaved ? 'Saved to bookmarks' : 'Removed from saved');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to update bookmark');
    }
  }

  openModal(): void {
    this.submitted.set(false);
    this.submitting.set(false);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  async submitApplication(): Promise<void> {
    const d = this.drive();
    if (!d) return;

    this.submitting.set(true);
    try {
      await this.drivesService.applyToDrive(d.id);
      this.submitted.set(true);
      this.drive.set({ ...d, hasApplied: true, applicationsCount: d.applicationsCount + 1 });
      this.toast.success(`Application submitted to ${d.company.name}!`);
      setTimeout(() => {
        this.closeModal();
      }, 1200);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to submit application');
    } finally {
      this.submitting.set(false);
    }
  }
}
