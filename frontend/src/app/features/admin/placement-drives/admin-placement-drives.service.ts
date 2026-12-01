import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { PlacementDrive } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { mapDriveFromApi } from '../../student/placement-drives/placement-drives.service';

@Injectable({
  providedIn: 'root'
})
export class AdminPlacementDrivesService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly drives = signal<PlacementDrive[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly search = signal<string>('');

  readonly filteredDrives = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.drives();
    return this.drives().filter(
      d =>
        d.jobTitle.toLowerCase().includes(q) ||
        d.company.name.toLowerCase().includes(q)
    );
  });

  async loadDrives(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const raw = await firstValueFrom(
        this.http.get<any[]>(`${this.apiUrl}/drives`)
      );
      this.drives.set((raw || []).map(mapDriveFromApi));
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load placement drives');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async createDrive(form: {
    companyId: string;
    jobTitle: string;
    jobDescription: string;
    ctc: number;
    location: string;
    jobType: PlacementDrive['jobType'];
    minCgpa: number;
    openings: number;
    applicationDeadline: string;
    eligibleDepartments: string[];
    requiredSkills: string[];
    selectionProcess: string[];
  }): Promise<void> {
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/drives`, form)
    );
    await this.loadDrives();
  }

  async updateDrive(id: string, updates: Record<string, any>): Promise<void> {
    await firstValueFrom(
      this.http.patch(`${this.apiUrl}/drives/${id}`, updates)
    );
    await this.loadDrives();
  }

  async deleteDrive(id: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${this.apiUrl}/drives/${id}`)
    );
    await this.loadDrives();
  }

  async toggleActive(id: string): Promise<boolean> {
    const res = await firstValueFrom(
      this.http.patch<{ is_active: boolean }>(`${this.apiUrl}/drives/${id}/toggle-active`, {})
    );
    await this.loadDrives();
    return Boolean(res?.is_active);
  }

  daysUntil(dateStr: string): number {
    const target = new Date(dateStr).getTime();
    const now = Date.now();
    return Math.max(0, Math.ceil((target - now) / (1000 * 60 * 60 * 24)));
  }
}
