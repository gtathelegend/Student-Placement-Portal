import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AdminCompaniesService } from './admin-companies.service';
import { Company } from '../../../core/models';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-companies',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div class="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200">
      <!-- Header -->
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 class="page-title">Company Management</h2>
          <p class="text-slate-500 text-sm mt-1">{{ companies().length }} companies registered</p>
        </div>
        <button (click)="openAddModal()" class="btn-primary gap-1.5 shadow-sm">
          <lucide-icon name="plus" [size]="14"></lucide-icon>
          <span>Add Company</span>
        </button>
      </div>

      <!-- Search Filter -->
      <div class="card p-4">
        <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
          <lucide-icon name="search" [size]="15" class="text-slate-400"></lucide-icon>
          <input
            type="text"
            placeholder="Search companies by name or industry..."
            [ngModel]="companiesService.search()"
            (ngModelChange)="companiesService.search.set($event)"
            class="bg-transparent text-sm placeholder-slate-400 outline-none flex-1 text-slate-800"
          />
        </div>
      </div>

      <!-- Companies Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        @for (company of filtered(); track company.id) {
          <div class="card p-5 hover:shadow-card-hover transition-shadow flex flex-col justify-between">
            <div>
              <div class="flex items-start justify-between mb-3">
                <div class="flex items-start gap-3">
                  @if (company.logoUrl) {
                    <img
                      [src]="company.logoUrl"
                      [alt]="company.name + ' logo'"
                      class="w-12 h-12 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 flex-shrink-0 shadow-sm" />
                  } @else {
                    <div [ngClass]="getLogoGradient(company.logo)" class="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-sm flex-shrink-0 shadow-sm">
                      {{ company.logo }}
                    </div>
                  }
                  <div>
                    <p class="font-semibold text-slate-900 text-sm">{{ company.name }}</p>
                    <span class="badge badge-slate text-xs mt-0.5">{{ company.industry }}</span>
                  </div>
                </div>

                <div class="flex gap-1">
                  <button
                    type="button"
                    (click)="openEditModal(company)"
                    class="btn-ghost p-1.5 text-slate-500 hover:text-indigo-600">
                    <lucide-icon name="edit-2" [size]="13"></lucide-icon>
                  </button>
                  <button
                    type="button"
                    (click)="deleteId.set(company.id)"
                    class="btn-ghost p-1.5 text-red-500 hover:bg-red-50 hover:text-red-600">
                    <lucide-icon name="trash-2" [size]="13"></lucide-icon>
                  </button>
                </div>
              </div>

              <p class="text-xs text-slate-600 line-clamp-2 mb-3 leading-relaxed">
                {{ company.description }}
              </p>

              <div class="space-y-1.5 text-xs text-slate-500 pt-2 border-t border-slate-100">
                <div class="flex items-center gap-1.5">
                  <lucide-icon name="map-pin" [size]="11" class="text-slate-400"></lucide-icon>
                  <span class="truncate">{{ company.headquarters }}</span>
                </div>
                @if (company.website) {
                  <a
                    [href]="company.website"
                    target="_blank"
                    rel="noreferrer"
                    class="flex items-center gap-1.5 text-indigo-600 hover:underline truncate">
                    <lucide-icon name="globe" [size]="11"></lucide-icon>
                    <span>{{ getWebsiteDisplay(company.website) }}</span>
                  </a>
                }
                <div class="flex items-center gap-1.5">
                  <lucide-icon name="mail" [size]="11" class="text-slate-400"></lucide-icon>
                  <span class="truncate">{{ company.contactEmail }}</span>
                </div>
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Add / Edit Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" (click)="onBackdropClick($event, 'form')">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div class="flex items-center justify-between mb-5">
              <h3 class="font-bold text-slate-900 font-heading text-lg">
                {{ editingCompany() ? 'Edit Company' : 'Add New Company' }}
              </h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 hover:text-slate-600">
                <lucide-icon name="x" [size]="18"></lucide-icon>
              </button>
            </div>

            <div class="space-y-3.5">
              <div class="grid grid-cols-3 gap-3">
                <div class="col-span-2">
                  <label class="label">Company Name *</label>
                  <input [(ngModel)]="form.name" placeholder="e.g. Google" class="input text-sm" />
                </div>
                <div>
                  <label class="label">Logo Letter</label>
                  <input [(ngModel)]="form.logo" placeholder="G" maxlength="2" class="input text-sm text-center uppercase font-bold" />
                </div>
              </div>

              <div>
                <label class="label">Industry *</label>
                <input [(ngModel)]="form.industry" placeholder="Technology, IT Services..." class="input text-sm" />
              </div>

              <div>
                <label class="label">Description</label>
                <textarea [(ngModel)]="form.description" rows="2" placeholder="Brief company overview..." class="input text-sm"></textarea>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="label">Website URL</label>
                  <input [(ngModel)]="form.website" placeholder="https://..." class="input text-sm" />
                </div>
                <div>
                  <label class="label">Headquarters</label>
                  <input [(ngModel)]="form.headquarters" placeholder="City, Country" class="input text-sm" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="label">Contact Email</label>
                  <input [(ngModel)]="form.contactEmail" type="email" placeholder="campus@company.com" class="input text-sm" />
                </div>
                <div>
                  <label class="label">Contact Person</label>
                  <input [(ngModel)]="form.contactPerson" placeholder="HR / Recruiter Name" class="input text-sm" />
                </div>
              </div>

              @if (editingCompany(); as current) {
                <div class="pt-2 border-t border-slate-100">
                  <label class="label">Company Logo Image (PNG, JPEG, SVG, WebP — max 2 MB)</label>
                  <div class="flex items-center gap-3 mt-1">
                    <label class="btn-secondary text-xs py-1.5 px-3 cursor-pointer gap-1.5" [class.opacity-60]="uploadingLogo()">
                      @if (uploadingLogo()) {
                        <lucide-icon name="loader" [size]="12" class="animate-spin"></lucide-icon> Uploading...
                      } @else {
                        <lucide-icon name="upload" [size]="12"></lucide-icon> {{ current.logoUrl ? 'Replace Logo' : 'Upload Logo' }}
                      }
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.svg,.webp,image/png,image/jpeg,image/svg+xml,image/webp"
                        class="hidden"
                        [disabled]="uploadingLogo()"
                        (change)="onLogoSelected($event, current.id)" />
                    </label>
                    @if (current.logoUrl) {
                      <button
                        type="button"
                        (click)="removeLogo(current.id)"
                        [disabled]="uploadingLogo()"
                        class="text-xs text-red-600 hover:underline">
                        Remove Logo
                      </button>
                    }
                  </div>
                </div>
              }
            </div>

            <div class="flex gap-3 mt-6">
              <button type="button" (click)="showModal.set(false)" class="btn-secondary flex-1 justify-center">Cancel</button>
              <button type="button" (click)="saveCompany()" [disabled]="saving()" class="btn-primary flex-1 justify-center gap-1.5">
                @if (saving()) {
                  <lucide-icon name="loader" [size]="14" class="animate-spin"></lucide-icon>
                  <span>Saving...</span>
                } @else {
                  <lucide-icon name="check" [size]="14"></lucide-icon>
                  <span>{{ editingCompany() ? 'Save Changes' : 'Add Company' }}</span>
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
            <h3 class="font-bold text-slate-900 text-base">Remove Company</h3>
            <p class="text-xs text-slate-500 mt-1 mb-5">Are you sure you want to remove this company from the registry? This action cannot be undone.</p>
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
export class AdminCompaniesComponent implements OnInit {
  companiesService = inject(AdminCompaniesService);
  private toast = inject(ToastService);

  readonly companies = this.companiesService.companies;
  readonly filtered = this.companiesService.filteredCompanies;

  showModal = signal(false);
  editingCompany = signal<Company | null>(null);
  deleteId = signal<string | null>(null);
  saving = signal(false);
  uploadingLogo = signal(false);

  form = {
    name: '',
    industry: '',
    description: '',
    website: '',
    headquarters: '',
    contactEmail: '',
    contactPerson: '',
    logo: ''
  };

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
    this.companiesService.loadCompanies().catch(() => {});
  }

  getLogoGradient(logo: string): string {
    return this.logoColors[logo] || 'bg-gradient-to-br from-slate-500 to-slate-700';
  }

  getWebsiteDisplay(url: string): string {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }

  openAddModal(): void {
    this.editingCompany.set(null);
    this.form = {
      name: '',
      industry: '',
      description: '',
      website: '',
      headquarters: '',
      contactEmail: '',
      contactPerson: '',
      logo: ''
    };
    this.showModal.set(true);
  }

  openEditModal(company: Company): void {
    this.editingCompany.set(company);
    this.form = {
      name: company.name,
      industry: company.industry,
      description: company.description,
      website: company.website,
      headquarters: company.headquarters,
      contactEmail: company.contactEmail,
      contactPerson: company.contactPerson,
      logo: company.logo
    };
    this.showModal.set(true);
  }

  async saveCompany(): Promise<void> {
    if (
      !this.form.name.trim() ||
      !this.form.industry.trim() ||
      !this.form.description.trim() ||
      !this.form.contactEmail.trim() ||
      !this.form.contactPerson.trim()
    ) {
      this.toast.error('Name, industry, description, contact email, and contact person are required');
      return;
    }
    const logo = this.form.logo.trim() || this.form.name.trim().slice(0, 2).toUpperCase();

    this.saving.set(true);
    try {
      const payload = {
        name: this.form.name.trim(),
        industry: this.form.industry.trim(),
        description: this.form.description.trim(),
        website: this.form.website.trim(),
        headquarters: this.form.headquarters.trim(),
        contactEmail: this.form.contactEmail.trim(),
        contactPerson: this.form.contactPerson.trim(),
        logo
      };

      const current = this.editingCompany();
      if (current) {
        await this.companiesService.updateCompany(current.id, payload);
        this.toast.success('Company updated successfully!');
      } else {
        await this.companiesService.addCompany(payload);
        this.toast.success('Company registered successfully!');
      }
      this.showModal.set(false);
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to save company');
    } finally {
      this.saving.set(false);
    }
  }

  async confirmDelete(id: string): Promise<void> {
    try {
      await this.companiesService.deleteCompany(id);
      this.deleteId.set(null);
      this.toast.success('Company removed successfully');
    } catch (err: any) {
      this.deleteId.set(null);
      this.toast.error(err?.error?.error || 'Failed to delete company');
    }
  }

  onBackdropClick(event: MouseEvent, type: 'form' | 'delete'): void {
    if (event.target === event.currentTarget) {
      if (type === 'form') this.showModal.set(false);
      if (type === 'delete') this.deleteId.set(null);
    }
  }

  async onLogoSelected(event: Event, companyId: string): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const allowed = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
    if (!allowed.includes(file.type)) {
      this.toast.error('Only PNG, JPEG, SVG, and WebP images are allowed');
      input.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      this.toast.error('Logo size must be 2 MB or less');
      input.value = '';
      return;
    }

    this.uploadingLogo.set(true);
    try {
      await this.companiesService.uploadLogo(companyId, file);
      const refreshed = this.companies().find(c => c.id === companyId) || null;
      this.editingCompany.set(refreshed);
      this.toast.success('Company logo uploaded');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to upload company logo');
    } finally {
      this.uploadingLogo.set(false);
      input.value = '';
    }
  }

  async removeLogo(companyId: string): Promise<void> {
    this.uploadingLogo.set(true);
    try {
      await this.companiesService.deleteLogo(companyId);
      const refreshed = this.companies().find(c => c.id === companyId) || null;
      this.editingCompany.set(refreshed);
      this.toast.success('Company logo removed');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to remove company logo');
    } finally {
      this.uploadingLogo.set(false);
    }
  }
}
