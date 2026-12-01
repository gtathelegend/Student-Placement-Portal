import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CompaniesService } from './companies.service';
import { PlacementDrivesService } from '../placement-drives/placement-drives.service';
import { LpaPipe } from '../../../shared/pipes/lpa.pipe';
import { ToastService } from '../../../core/services/toast.service';
import { Company, PlacementDrive } from '../../../core/models';

@Component({
  selector: 'app-company-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule, LpaPipe],
  template: `
    <div class="max-w-5xl mx-auto space-y-5 animate-in fade-in duration-200">
      
      @if (loading()) {
        <div class="card p-12 text-center space-y-3">
          <lucide-icon name="loader" [size]="28" class="animate-spin text-indigo-600 mx-auto"></lucide-icon>
          <p class="text-sm text-slate-500">Loading company details...</p>
        </div>
      } @else if (loadError()) {
        <div class="text-center py-12 card p-8 space-y-3 border-red-200 bg-red-50/40">
          <p class="text-red-700 text-sm font-medium">{{ loadError() }}</p>
          <a routerLink="/student/companies" class="btn-primary inline-flex items-center gap-2 no-underline text-xs">
            <lucide-icon name="arrow-left" [size]="14"></lucide-icon> Back to companies
          </a>
        </div>
      } @else if (!company()) {
        <div class="text-center py-16 card p-8">
          <p class="text-slate-500">Company not found or no longer available.</p>
          <a routerLink="/student/companies" class="btn-primary mt-4 inline-flex items-center gap-2 no-underline">
            <lucide-icon name="arrow-left" [size]="14"></lucide-icon> Back to companies
          </a>
        </div>
      } @else {
        @let c = company()!;

        <!-- Back Button -->
        <button 
          type="button" 
          (click)="goBack()" 
          class="btn-ghost text-xs -ml-1 gap-1.5 text-slate-500 hover:text-slate-800">
          <lucide-icon name="arrow-left" [size]="14"></lucide-icon> Back to companies
        </button>

        <!-- Company Header Card -->
        <div class="card p-6">
          <div class="flex items-start gap-5 flex-wrap">
            <div [ngClass]="getLogoGradient(c.logo)" class="w-20 h-20 rounded-2xl flex items-center justify-center font-bold text-white text-2xl flex-shrink-0 shadow-md">
              {{ c.logo }}
            </div>
            
            <div class="flex-1 min-w-0">
              <h1 class="text-2xl font-bold text-slate-900 font-heading">{{ c.name }}</h1>
              <p class="text-slate-500 text-sm mt-0.5">{{ c.industry }}</p>
              
              <div class="flex flex-wrap gap-4 mt-3 text-sm text-slate-600">
                <span class="flex items-center gap-1.5">
                  <lucide-icon name="map-pin" [size]="13" class="text-slate-400"></lucide-icon>
                  <span>{{ c.headquarters }}</span>
                </span>
                
                @if (c.website) {
                  <a 
                    [href]="c.website" 
                    target="_blank" 
                    rel="noreferrer" 
                    class="flex items-center gap-1.5 text-indigo-600 hover:underline">
                    <lucide-icon name="globe" [size]="13"></lucide-icon>
                    <span>{{ getWebsiteDisplay(c.website) }}</span>
                  </a>
                }
                
                @if (c.contactEmail) {
                  <span class="flex items-center gap-1.5">
                    <lucide-icon name="mail" [size]="13" class="text-slate-400"></lucide-icon>
                    <span>{{ c.contactEmail }}</span>
                  </span>
                }
              </div>
            </div>

            @if (c.avgPackage) {
              <div class="flex flex-col gap-2 text-right">
                <div>
                  <p class="text-xs text-slate-500 font-medium">Avg Package</p>
                  <p class="font-bold text-indigo-700 text-lg font-heading">{{ c.avgPackage | lpa }}</p>
                </div>
              </div>
            }
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <!-- Main Content (2 cols) -->
          <div class="lg:col-span-2 space-y-5">
            <!-- About Section -->
            <div class="card p-5">
              <h2 class="font-semibold text-slate-900 mb-3 text-base">About {{ c.name }}</h2>
              <p class="text-sm text-slate-600 leading-relaxed">{{ c.description }}</p>
            </div>

            <!-- Available Positions -->
            <div class="card overflow-hidden">
              <div class="p-5 border-b border-slate-100 flex items-center justify-between">
                <h2 class="font-semibold text-slate-900 text-base">Available Positions ({{ drives().length }})</h2>
              </div>

              @if (drives().length === 0) {
                <div class="p-8 text-center">
                  <p class="text-slate-400 text-sm">No active placement drives for {{ c.name }} at this moment.</p>
                </div>
              } @else {
                <div class="divide-y divide-slate-50">
                  @for (drive of drives(); track drive.id) {
                    @let days = companiesService.daysUntil(drive.applicationDeadline);
                    @let isUrgent = days <= 5;
                    <div class="p-4 hover:bg-slate-50 transition-colors">
                      <div class="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                          <p class="font-medium text-slate-900 text-sm">{{ drive.jobTitle }}</p>
                          <p class="text-xs text-slate-500 mt-0.5">{{ drive.location }} · {{ drive.jobType }}</p>
                          <div class="flex gap-1.5 mt-2">
                            <span class="badge badge-slate">CGPA {{ drive.minCgpa }}+</span>
                            <span class="badge" [ngClass]="isUrgent ? 'badge-danger' : 'badge-warning'">
                              {{ days }}d left
                            </span>
                          </div>
                        </div>

                        <div class="text-right flex-shrink-0">
                          <p class="font-bold text-indigo-700 text-sm">{{ drive.ctc | lpa }}</p>
                          <div class="flex gap-2 mt-2">
                            <a 
                              [routerLink]="['/student/placement-drives', drive.id]" 
                              class="btn-secondary text-xs py-1 px-2.5 no-underline">
                              Details
                            </a>
                            <button 
                              type="button" 
                              (click)="applyToDrive(drive)" 
                              class="btn-primary text-xs py-1 px-2.5">
                              Apply
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>

          <!-- Sidebar (1 col) -->
          <div class="space-y-5">
            <!-- Recruitment Snapshot -->
            <div class="card p-5">
              <h3 class="font-semibold text-slate-900 text-sm mb-3">Recruitment Snapshot</h3>
              <div class="space-y-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs text-slate-500">Industry</span>
                  <span class="text-xs font-medium text-slate-900">{{ c.industry }}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-xs text-slate-500">Active Roles</span>
                  <span class="text-xs font-semibold text-indigo-700">{{ c.opportunitiesCount }}</span>
                </div>
                @if (c.placedStudents) {
                  <div class="flex items-center justify-between">
                    <span class="text-xs text-slate-500">VGU Alumni Placed</span>
                    <span class="text-xs font-semibold text-green-600">{{ c.placedStudents }} students</span>
                  </div>
                }
                @if (c.contactPerson) {
                  <div class="flex items-center justify-between">
                    <span class="text-xs text-slate-500">Campus Contact</span>
                    <span class="text-xs font-medium text-slate-900">{{ c.contactPerson }}</span>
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
export class CompanyDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  companiesService = inject(CompaniesService);
  private placementDrivesService = inject(PlacementDrivesService);
  private toast = inject(ToastService);

  company = signal<Company | undefined>(undefined);
  drives = signal<PlacementDrive[]>([]);
  loading = signal(false);
  loadError = signal<string | null>(null);

  private logoColors: Record<string, string> = {
    G: 'bg-gradient-to-br from-blue-500 to-green-500',
    M: 'bg-gradient-to-br from-blue-600 to-cyan-500',
    A: 'bg-gradient-to-br from-orange-500 to-yellow-400',
    I: 'bg-gradient-to-br from-blue-700 to-indigo-600',
    T: 'bg-gradient-to-br from-blue-800 to-blue-600',
    Ac: 'bg-gradient-to-br from-purple-600 to-pink-500',
    D: 'bg-gradient-to-br from-green-700 to-teal-500',
    W: 'bg-gradient-to-br from-orange-600 to-red-500',
    F: 'bg-gradient-to-br from-yellow-400 to-orange-500',
    Z: 'bg-gradient-to-br from-red-500 to-rose-400'
  };

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.loadCompany(id);
      }
    });
  }

  private async loadCompany(id: string): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      const res = await this.companiesService.fetchCompanyById(id);
      this.company.set(res.company);
      this.drives.set(res.drives);
    } catch (err: any) {
      this.loadError.set(err?.error?.error || 'Failed to load company details');
    } finally {
      this.loading.set(false);
    }
  }

  goBack(): void {
    this.router.navigate(['/student/companies']);
  }

  getLogoGradient(logo: string): string {
    return this.logoColors[logo] || 'bg-gradient-to-br from-slate-500 to-slate-700';
  }

  getWebsiteDisplay(url: string): string {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }

  async applyToDrive(drive: PlacementDrive): Promise<void> {
    try {
      await this.placementDrivesService.applyToDrive(drive.id);
      this.toast.success(`Application submitted to ${drive.company.name}!`);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to submit application');
    }
  }
}
