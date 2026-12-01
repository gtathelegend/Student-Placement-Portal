import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AdminPlacementDrivesService } from './admin-placement-drives.service';
import { AdminCompaniesService } from '../companies/admin-companies.service';
import { LpaPipe } from '../../../shared/pipes/lpa.pipe';
import { PlacementDrive } from '../../../core/models';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-placement-drives',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, LucideAngularModule, LpaPipe],
  template: `
    <div class="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200">
      <!-- Header -->
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 class="page-title">Placement Drive Management</h2>
          <p class="text-slate-500 text-sm mt-1">{{ activeCount() }} active drives currently recruiting</p>
        </div>
        <button (click)="openCreateModal()" class="btn-primary gap-1.5 shadow-sm">
          <lucide-icon name="plus" [size]="14"></lucide-icon>
          <span>Create Drive</span>
        </button>
      </div>

      <!-- Search Toolbar -->
      <div class="card p-4">
        <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
          <lucide-icon name="search" [size]="15" class="text-slate-400"></lucide-icon>
          <input
            type="text"
            placeholder="Search drives by job title or recruiting company..."
            [ngModel]="drivesService.search()"
            (ngModelChange)="drivesService.search.set($event)"
            class="bg-transparent text-sm placeholder-slate-400 outline-none flex-1 text-slate-800"
          />
        </div>
      </div>

      <!-- Drives Table -->
      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-slate-50 border-b border-slate-100">
              <tr>
                <th class="table-th">Drive</th>
                <th class="table-th hidden md:table-cell">Package</th>
                <th class="table-th hidden lg:table-cell">Deadline</th>
                <th class="table-th hidden xl:table-cell">Applications</th>
                <th class="table-th">Status</th>
                <th class="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50">
              @if (filtered().length === 0) {
                <tr>
                  <td colspan="6" class="py-12 text-center text-sm text-slate-400">No placement drives found</td>
                </tr>
              } @else {
                @for (drive of filtered(); track drive.id) {
                  @let days = drivesService.daysUntil(drive.applicationDeadline);
                  <tr class="hover:bg-slate-50/50 transition-colors">
                    <!-- Drive info -->
                    <td class="table-td">
                      <div class="flex items-start gap-3">
                        <div class="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs flex-shrink-0">
                          {{ drive.company.logo }}
                        </div>
                        <div>
                          <p class="font-semibold text-slate-900 text-sm leading-tight">{{ drive.jobTitle }}</p>
                          <p class="text-xs text-slate-500 mt-0.5">{{ drive.company.name }} · {{ drive.location }}</p>
                          <div class="flex gap-1.5 mt-1.5">
                            <span class="badge badge-slate text-xs">{{ drive.jobType }}</span>
                            <span class="badge badge-slate text-xs">CGPA {{ drive.minCgpa }}+</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <!-- Package -->
                    <td class="table-td hidden md:table-cell">
                      <span class="font-bold text-indigo-700 text-sm">{{ drive.ctc | lpa }}</span>
                    </td>

                    <!-- Deadline -->
                    <td class="table-td hidden lg:table-cell">
                      <p class="text-sm text-slate-700">{{ drive.applicationDeadline | date:'mediumDate' }}</p>
                      <p class="text-xs text-slate-400" [ngClass]="days <= 5 ? 'text-red-500 font-semibold' : ''">
                        {{ days }} days left
                      </p>
                    </td>

                    <!-- Applications -->
                    <td class="table-td hidden xl:table-cell">
                      <span class="text-sm font-medium text-slate-800">{{ drive.applicationsCount || 0 }}</span>
                      <span class="text-xs text-slate-400 ml-1">applicants</span>
                    </td>

                    <!-- Status toggle -->
                    <td class="table-td">
                      <button
                        type="button"
                        (click)="toggleActive(drive.id)"
                        class="badge cursor-pointer transition-colors"
                        [ngClass]="drive.isActive ? 'badge-success hover:bg-green-200' : 'badge-slate hover:bg-slate-200'">
                        {{ drive.isActive ? 'Active' : 'Inactive' }}
                      </button>
                    </td>

                    <!-- Actions -->
                    <td class="table-td text-right">
                      <div class="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          (click)="deleteId.set(drive.id)"
                          class="btn-ghost p-1.5 text-red-500 hover:bg-red-50 hover:text-red-600"
                          title="Delete drive">
                          <lucide-icon name="trash-2" [size]="14"></lucide-icon>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Create Drive Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" (click)="onBackdropClick($event, 'create')">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div class="flex items-center justify-between mb-5">
              <h3 class="font-bold text-slate-900 font-heading text-lg">Create Placement Drive</h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 hover:text-slate-600">
                <lucide-icon name="x" [size]="18"></lucide-icon>
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <!-- Company -->
              <div class="sm:col-span-2">
                <label class="label">Recruiting Company *</label>
                <select [(ngModel)]="form.companyId" class="input text-sm">
                  <option value="" disabled>Select Company</option>
                  @for (c of companies(); track c.id) {
                    <option [value]="c.id">{{ c.name }} ({{ c.industry }})</option>
                  }
                </select>
              </div>

              <!-- Job Title -->
              <div>
                <label class="label">Job Title *</label>
                <input [(ngModel)]="form.jobTitle" placeholder="e.g. Software Engineer" class="input text-sm" />
              </div>

              <!-- Package CTC -->
              <div>
                <label class="label">CTC (in LPA) *</label>
                <input [(ngModel)]="form.ctc" type="number" step="0.5" placeholder="e.g. 12.5" class="input text-sm" />
              </div>

              <!-- Location -->
              <div>
                <label class="label">Location</label>
                <input [(ngModel)]="form.location" placeholder="e.g. Bengaluru / Hybrid" class="input text-sm" />
              </div>

              <!-- Job Type -->
              <div>
                <label class="label">Job Type</label>
                <select [(ngModel)]="form.jobType" class="input text-sm">
                  <option value="Full-time">Full-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>

              <!-- Min CGPA -->
              <div>
                <label class="label">Min. CGPA Cutoff</label>
                <input [(ngModel)]="form.minCgpa" type="number" step="0.1" placeholder="e.g. 7.0" class="input text-sm" />
              </div>

              <!-- Openings -->
              <div>
                <label class="label">Total Openings</label>
                <input [(ngModel)]="form.openings" type="number" placeholder="e.g. 10" class="input text-sm" />
              </div>

              <!-- Deadline -->
              <div class="sm:col-span-2">
                <label class="label">Application Deadline *</label>
                <input [(ngModel)]="form.applicationDeadline" type="date" class="input text-sm" />
              </div>

              <!-- Eligible Departments -->
              <div class="sm:col-span-2">
                <label class="label">Eligible Departments (comma-separated)</label>
                <input [(ngModel)]="form.eligibleDepartments" placeholder="Computer Science, Information Technology" class="input text-sm" />
              </div>

              <!-- Required Skills -->
              <div class="sm:col-span-2">
                <label class="label">Required Skills (comma-separated)</label>
                <input [(ngModel)]="form.requiredSkills" placeholder="Java, Python, Data Structures" class="input text-sm" />
              </div>

              <!-- Process -->
              <div class="sm:col-span-2">
                <label class="label">Selection Process (comma-separated)</label>
                <input [(ngModel)]="form.selectionProcess" placeholder="Online Assessment, Technical Round, HR Round" class="input text-sm" />
              </div>

              <!-- Description -->
              <div class="sm:col-span-2">
                <label class="label">Job Description</label>
                <textarea [(ngModel)]="form.jobDescription" rows="3" placeholder="Overview of expectations..." class="input text-sm"></textarea>
              </div>
            </div>

            <div class="flex gap-3 mt-6">
              <button type="button" (click)="showModal.set(false)" class="btn-secondary flex-1 justify-center">Cancel</button>
              <button type="button" (click)="saveDrive()" [disabled]="saving()" class="btn-primary flex-1 justify-center gap-1.5">
                @if (saving()) {
                  <lucide-icon name="loader" [size]="14" class="animate-spin"></lucide-icon>
                  <span>Creating...</span>
                } @else {
                  <lucide-icon name="check" [size]="14"></lucide-icon>
                  <span>Publish Drive</span>
                }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Delete Confirmation Modal -->
      @if (deleteId(); as id) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" (click)="onBackdropClick($event, 'delete')">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-sm p-6 text-center animate-in zoom-in-95 duration-150">
            <div class="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <lucide-icon name="trash-2" [size]="20"></lucide-icon>
            </div>
            <h3 class="font-bold text-slate-900 text-base">Delete Placement Drive</h3>
            <p class="text-xs text-slate-500 mt-1 mb-5">Are you sure you want to delete this placement drive? Existing student applications will be affected.</p>
            <div class="flex gap-3">
              <button type="button" (click)="deleteId.set(null)" class="btn-secondary flex-1 justify-center">Cancel</button>
              <button type="button" (click)="confirmDelete(id)" class="btn-danger flex-1 justify-center">Delete</button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminPlacementDrivesComponent implements OnInit {
  drivesService = inject(AdminPlacementDrivesService);
  companiesService = inject(AdminCompaniesService);
  private toast = inject(ToastService);

  readonly filtered = this.drivesService.filteredDrives;
  readonly companies = this.companiesService.companies;

  showModal = signal(false);
  deleteId = signal<string | null>(null);
  saving = signal(false);

  form = {
    companyId: '',
    jobTitle: '',
    jobDescription: '',
    ctc: '',
    location: '',
    jobType: 'Full-time' as PlacementDrive['jobType'],
    minCgpa: '6.5',
    openings: '5',
    applicationDeadline: '',
    eligibleDepartments: 'Computer Science, Information Technology',
    requiredSkills: 'Java, Python, SQL',
    selectionProcess: 'Online Test, Technical Interview, HR Interview'
  };

  ngOnInit(): void {
    this.drivesService.loadDrives().catch(() => {});
    this.companiesService.loadCompanies().catch(() => {});
  }

  activeCount(): number {
    return this.drivesService.drives().filter(d => d.isActive).length;
  }

  openCreateModal(): void {
    const cos = this.companies();
    this.form = {
      companyId: cos.length > 0 ? cos[0].id : '',
      jobTitle: '',
      jobDescription: '',
      ctc: '8.0',
      location: 'Bengaluru / Jaipur',
      jobType: 'Full-time',
      minCgpa: '6.5',
      openings: '10',
      applicationDeadline: '2026-12-31',
      eligibleDepartments: 'Computer Science, Information Technology',
      requiredSkills: 'Java, Python, SQL',
      selectionProcess: 'Online Test, Technical Interview, HR Interview'
    };
    this.showModal.set(true);
  }

  async saveDrive(): Promise<void> {
    const depts = this.form.eligibleDepartments.split(',').map(s => s.trim()).filter(Boolean);
    const ctc = parseFloat(this.form.ctc);
    if (!this.form.companyId || !this.form.jobTitle.trim() || isNaN(ctc) || ctc < 0 || depts.length === 0 || !this.form.applicationDeadline) {
      this.toast.error('Company, job title, valid CTC, eligible departments, and deadline are required');
      return;
    }

    this.saving.set(true);
    try {
      await this.drivesService.createDrive({
        companyId: this.form.companyId,
        jobTitle: this.form.jobTitle.trim(),
        jobDescription: this.form.jobDescription.trim() || 'Role details and expectations',
        ctc,
        location: this.form.location.trim() || 'Onsite',
        jobType: this.form.jobType,
        minCgpa: parseFloat(this.form.minCgpa) || 6.0,
        openings: parseInt(this.form.openings, 10) || 1,
        applicationDeadline: this.form.applicationDeadline,
        eligibleDepartments: depts,
        requiredSkills: this.form.requiredSkills.split(',').map(s => s.trim()).filter(Boolean),
        selectionProcess: this.form.selectionProcess.split(',').map(s => s.trim()).filter(Boolean)
      });
      this.showModal.set(false);
      this.toast.success('Placement drive created and published!');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to create placement drive');
    } finally {
      this.saving.set(false);
    }
  }

  async toggleActive(id: string): Promise<void> {
    try {
      const isNowActive = await this.drivesService.toggleActive(id);
      this.toast.success(isNowActive ? 'Drive published' : 'Drive unpublished');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to update drive status');
    }
  }

  async confirmDelete(id: string): Promise<void> {
    try {
      await this.drivesService.deleteDrive(id);
      this.deleteId.set(null);
      this.toast.success('Drive deleted successfully');
    } catch (err: any) {
      this.deleteId.set(null);
      this.toast.error(err?.error?.error || 'Failed to delete drive');
    }
  }

  onBackdropClick(event: MouseEvent, type: 'create' | 'delete'): void {
    if (event.target === event.currentTarget) {
      if (type === 'create') this.showModal.set(false);
      if (type === 'delete') this.deleteId.set(null);
    }
  }
}
