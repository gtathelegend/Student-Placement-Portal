import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { CompaniesService } from './companies.service';
import { Company } from '../../../core/models';

@Component({
  selector: 'app-companies',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, LucideAngularModule],
  template: `
    <div class="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200">
      <div>
        <h2 class="page-title">Company Directory</h2>
        <p class="text-slate-500 text-sm mt-1">Explore recruiting partners participating in campus placements at Vivekananda Global University.</p>
      </div>

      <!-- Search & Industry Filter -->
      <div class="card p-4 flex flex-col sm:flex-row gap-3">
        <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex-1 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
          <lucide-icon name="search" [size]="15" class="text-slate-400"></lucide-icon>
          <input
            type="text"
            placeholder="Search companies by name or description..."
            [ngModel]="companiesService.search()"
            (ngModelChange)="companiesService.search.set($event)"
            class="bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none flex-1"
          />
        </div>
        <select
          [ngModel]="companiesService.industryFilter()"
          (ngModelChange)="companiesService.industryFilter.set($event)"
          class="input w-auto text-sm">
          @for (ind of companiesService.industries; track ind) {
            <option [value]="ind">{{ ind }}</option>
          }
        </select>
      </div>

      <p class="text-sm text-slate-500">
        Showing <span class="font-semibold text-slate-900">{{ filteredCompanies().length }}</span> companies
      </p>

      @if (companiesService.loading()) {
        <div class="card p-12 text-center space-y-3">
          <lucide-icon name="loader" [size]="28" class="animate-spin text-indigo-600 mx-auto"></lucide-icon>
          <p class="text-sm text-slate-500">Loading companies...</p>
        </div>
      } @else if (companiesService.error()) {
        <div class="card p-8 text-center space-y-3 border-red-200 bg-red-50/40">
          <lucide-icon name="alert-circle" [size]="28" class="text-red-500 mx-auto"></lucide-icon>
          <p class="text-sm font-medium text-red-700">{{ companiesService.error() }}</p>
          <button type="button" (click)="reload()" class="btn-primary text-xs py-1.5 px-4">Retry</button>
        </div>
      } @else if (filteredCompanies().length === 0) {
        <div class="card p-12 text-center">
          <lucide-icon name="building-2" [size]="40" class="text-slate-300 mx-auto mb-3"></lucide-icon>
          <h3 class="font-bold text-slate-800 text-base">No companies match your search</h3>
          <p class="text-slate-500 text-sm mt-1">Try clearing your search query or selecting 'All Industries'.</p>
        </div>
      } @else {
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          @for (company of filteredCompanies(); track company.id) {
            <div class="card p-5 hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between group">
              <div>
                <div class="flex items-start gap-4 mb-3">
                  <div [ngClass]="getLogoGradient(company.logo)" class="w-14 h-14 rounded-xl flex items-center justify-center font-bold text-white text-lg flex-shrink-0 shadow-sm">
                    {{ company.logo }}
                  </div>
                  <div class="min-w-0">
                    <h3 class="font-bold text-slate-900 text-sm leading-tight group-hover:text-indigo-600 transition-colors">
                      {{ company.name }}
                    </h3>
                    <span class="badge badge-slate text-xs mt-1">{{ company.industry }}</span>
                  </div>
                </div>

                <p class="text-xs text-slate-600 leading-relaxed line-clamp-2 mb-3">
                  {{ company.description }}
                </p>

                <div class="border-t border-slate-100 pt-3 space-y-2">
                  <div class="flex items-center gap-2 text-xs text-slate-500">
                    <lucide-icon name="building-2" [size]="11" class="text-slate-400"></lucide-icon>
                    <span class="truncate">{{ company.headquarters }}</span>
                  </div>
                  @if (company.website) {
                    <a
                      [href]="company.website"
                      target="_blank"
                      rel="noreferrer"
                      class="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-700 transition-colors truncate">
                      <lucide-icon name="globe" [size]="11"></lucide-icon>
                      <span>{{ getWebsiteDisplay(company.website) }}</span>
                    </a>
                  }
                </div>
              </div>

              <div class="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                <div class="flex gap-3 text-xs">
                  <span class="text-slate-500">
                    <span class="font-semibold text-indigo-700">{{ company.opportunitiesCount }}</span> open roles
                  </span>
                  @if (company.placedStudents) {
                    <span class="text-slate-500">
                      <span class="font-semibold text-green-600">{{ company.placedStudents }}</span> placed
                    </span>
                  }
                </div>
                <a
                  [routerLink]="['/student/companies', company.id]"
                  class="btn-ghost text-xs py-1.5 px-2.5 gap-1 text-indigo-600 font-medium hover:text-indigo-700 no-underline">
                  <span>View</span>
                  <lucide-icon name="arrow-right" [size]="12"></lucide-icon>
                </a>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class CompaniesComponent implements OnInit {
  companiesService = inject(CompaniesService);

  readonly filteredCompanies = this.companiesService.filteredCompanies;

  ngOnInit(): void {
    this.reload();
  }

  async reload(): Promise<void> {
    try {
      await this.companiesService.loadCompanies();
    } catch {
      // Handled via companiesService.error()
    }
  }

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

  getLogoGradient(logo: string): string {
    return this.logoColors[logo] || 'bg-gradient-to-br from-slate-500 to-slate-700';
  }

  getWebsiteDisplay(url: string): string {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }
}
