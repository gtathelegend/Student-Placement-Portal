import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Company, PlacementDrive } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { mapDriveFromApi } from '../placement-drives/placement-drives.service';

export function mapCompanyFromApi(c: any): Company {
  const drives: any[] = Array.isArray(c.placement_drives) ? c.placement_drives : [];
  const activeCount = drives.filter(d => d.is_active !== false).length;

  return {
    id: c.id,
    name: c.name || '',
    industry: c.industry || '',
    description: c.description || '',
    website: c.website || '',
    headquarters: c.headquarters || '',
    contactEmail: c.contact_email || '',
    contactPerson: c.contact_person || '',
    logo: c.logo || (c.name ? String(c.name).slice(0, 2).toUpperCase() : 'CO'),
    logoUrl: c.logo_url || undefined,
    opportunitiesCount: activeCount
  };
}

@Injectable({
  providedIn: 'root'
})
export class CompaniesService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly companies = signal<Company[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly search = signal<string>('');
  readonly industryFilter = signal<string>('All Industries');

  readonly industries = [
    'All Industries',
    'Technology',
    'IT Services',
    'E-Commerce',
    'Consulting',
    'Software / SaaS'
  ];

  readonly filteredCompanies = computed(() => {
    const q = this.search().trim().toLowerCase();
    const ind = this.industryFilter();

    return this.companies().filter(c => {
      if (q && !c.name.toLowerCase().includes(q) && !c.description.toLowerCase().includes(q)) {
        return false;
      }
      if (ind !== 'All Industries' && c.industry !== ind) {
        return false;
      }
      return true;
    });
  });

  async loadCompanies(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const raw = await firstValueFrom(
        this.http.get<any[]>(`${this.apiUrl}/companies`)
      );
      this.companies.set((raw || []).map(mapCompanyFromApi));
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load companies');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async fetchCompanyById(id: string): Promise<{ company: Company; drives: PlacementDrive[] }> {
    const raw = await firstValueFrom(
      this.http.get<any>(`${this.apiUrl}/companies/${id}`)
    );
    const company = mapCompanyFromApi(raw);
    const drives = (Array.isArray(raw.placement_drives) ? raw.placement_drives : [])
      .filter((d: any) => d.is_active !== false)
      .map((d: any) => mapDriveFromApi({ ...d, companies: d.companies || raw }));

    return { company, drives };
  }

  getCompanyById(id: string): Company | undefined {
    return this.companies().find(c => c.id === id);
  }

  daysUntil(dateStr: string): number {
    const target = new Date(dateStr).getTime();
    const now = Date.now();
    return Math.max(0, Math.ceil((target - now) / (1000 * 60 * 60 * 24)));
  }
}
