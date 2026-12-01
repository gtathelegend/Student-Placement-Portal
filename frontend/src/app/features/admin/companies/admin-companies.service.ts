import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Company } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { mapCompanyFromApi } from '../../student/companies/companies.service';

@Injectable({
  providedIn: 'root'
})
export class AdminCompaniesService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly companies = signal<Company[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly search = signal<string>('');

  readonly filteredCompanies = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.companies();
    return this.companies().filter(
      c => c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q)
    );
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

  async addCompany(data: Omit<Company, 'id' | 'opportunitiesCount'>): Promise<void> {
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/companies`, data)
    );
    await this.loadCompanies();
  }

  async updateCompany(id: string, data: Partial<Company>): Promise<void> {
    await firstValueFrom(
      this.http.put(`${this.apiUrl}/companies/${id}`, data)
    );
    await this.loadCompanies();
  }

  async deleteCompany(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${this.apiUrl}/companies/${id}`)
    );
    await this.loadCompanies();
  }

  async uploadLogo(id: string, file: File): Promise<{ path: string; logoUrl: string }> {
    const formData = new FormData();
    formData.append('logo', file);
    const res = await firstValueFrom(
      this.http.post<{ path: string; logoUrl: string }>(`${this.apiUrl}/companies/${id}/logo`, formData)
    );
    await this.loadCompanies();
    return res;
  }

  async deleteLogo(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${this.apiUrl}/companies/${id}/logo`)
    );
    await this.loadCompanies();
  }
}
