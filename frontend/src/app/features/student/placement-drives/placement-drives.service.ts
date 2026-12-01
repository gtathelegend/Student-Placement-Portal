import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { PlacementDrive, Company, Student } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { ProfileService } from '../profile/profile.service';

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
}

export function mapDriveFromApi(d: any): PlacementDrive {
  const c = d.companies || {};
  const company: Company = {
    id: c.id || d.company_id || '',
    name: c.name || 'Company',
    industry: c.industry || '',
    description: c.description || '',
    website: c.website || '',
    headquarters: c.headquarters || '',
    contactEmail: c.contact_email || '',
    contactPerson: c.contact_person || '',
    logo: c.logo || (c.name ? String(c.name).slice(0, 2).toUpperCase() : 'CO'),
    opportunitiesCount: c.opportunitiesCount || 0
  };

  return {
    id: d.id,
    companyId: d.company_id,
    company,
    jobTitle: d.job_title || '',
    jobDescription: d.job_description || '',
    responsibilities: Array.isArray(d.responsibilities) ? d.responsibilities : [],
    qualifications: Array.isArray(d.qualifications) ? d.qualifications : [],
    eligibleDepartments: Array.isArray(d.eligible_departments) ? d.eligible_departments : [],
    minCgpa: Number(d.min_cgpa ?? 0),
    requiredSkills: Array.isArray(d.required_skills) ? d.required_skills : [],
    ctc: Number(d.ctc ?? 0),
    location: d.location || '',
    jobType: d.job_type || 'Full-time',
    applicationDeadline: d.application_deadline,
    openings: Number(d.openings ?? 1),
    selectionProcess: Array.isArray(d.selection_process) ? d.selection_process : [],
    importantDates: Array.isArray(d.important_dates) ? d.important_dates : [],
    isActive: d.is_active !== false,
    isBookmarked: Boolean(d.isBookmarked),
    hasApplied: Boolean(d.hasApplied),
    applicationsCount: Number(d.applications_count ?? 0)
  };
}

@Injectable({
  providedIn: 'root'
})
export class PlacementDrivesService {
  private http = inject(HttpClient);
  private profileService = inject(ProfileService);
  private readonly apiUrl = environment.apiUrl;

  readonly drives = signal<PlacementDrive[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly applyingDriveId = signal<string | null>(null);

  readonly search = signal<string>('');
  readonly departmentFilter = signal<string>('All Departments');
  readonly typeFilter = signal<string>('All Types');
  readonly minCgpa = signal<string>('');
  readonly sortBy = signal<string>('newest');

  readonly filteredDrives = computed(() => {
    const q = this.search().trim().toLowerCase();
    const dept = this.departmentFilter();
    const type = this.typeFilter();
    const cgpa = parseFloat(this.minCgpa());
    const sort = this.sortBy();

    return this.drives()
      .filter(d => {
        if (q && !d.jobTitle.toLowerCase().includes(q) && !d.company.name.toLowerCase().includes(q)) {
          return false;
        }
        if (dept !== 'All Departments' && !d.eligibleDepartments.includes(dept)) {
          return false;
        }
        if (type !== 'All Types' && d.jobType !== type) {
          return false;
        }
        if (!isNaN(cgpa) && d.minCgpa > cgpa) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === 'deadline') {
          return new Date(a.applicationDeadline).getTime() - new Date(b.applicationDeadline).getTime();
        }
        if (sort === 'package_desc') {
          return b.ctc - a.ctc;
        }
        if (sort === 'package_asc') {
          return a.ctc - b.ctc;
        }
        return 0;
      });
  });

  async loadDrives(activeOnly = true): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const url = activeOnly
        ? `${this.apiUrl}/drives?activeOnly=true`
        : `${this.apiUrl}/drives`;
      const raw = await firstValueFrom(this.http.get<any[]>(url));
      this.drives.set((raw || []).map(mapDriveFromApi));
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load placement drives');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async fetchDriveById(id: string): Promise<PlacementDrive> {
    const raw = await firstValueFrom(this.http.get<any>(`${this.apiUrl}/drives/${id}`));
    const mapped = mapDriveFromApi(raw);
    this.drives.update(list => {
      const exists = list.some(d => d.id === mapped.id);
      return exists ? list.map(d => (d.id === mapped.id ? mapped : d)) : [...list, mapped];
    });
    return mapped;
  }

  getDriveById(id: string): PlacementDrive | undefined {
    return this.drives().find(d => d.id === id);
  }

  async toggleBookmark(id: string): Promise<boolean> {
    const res = await firstValueFrom(
      this.http.post<{ bookmarked: boolean }>(`${this.apiUrl}/drives/${id}/bookmark`, {})
    );
    this.drives.update(list =>
      list.map(d => (d.id === id ? { ...d, isBookmarked: res.bookmarked } : d))
    );
    return res.bookmarked;
  }

  async applyToDrive(driveId: string): Promise<any> {
    this.applyingDriveId.set(driveId);
    try {
      const app = await firstValueFrom(
        this.http.post<any>(`${this.apiUrl}/applications`, { driveId })
      );
      this.drives.update(list =>
        list.map(d =>
          d.id === driveId
            ? { ...d, hasApplied: true, applicationsCount: d.applicationsCount + 1 }
            : d
        )
      );
      return app;
    } finally {
      this.applyingDriveId.set(null);
    }
  }

  checkEligibility(drive: PlacementDrive, studentOverride?: Student): EligibilityResult {
    const student = studentOverride || this.profileService.student();
    const reasons: string[] = [];

    if (!drive.isActive) {
      reasons.push('This placement drive is currently inactive.');
    }
    if (new Date(drive.applicationDeadline).getTime() < Date.now()) {
      reasons.push('The application deadline has passed.');
    }
    if (drive.hasApplied) {
      reasons.push('You have already applied to this drive.');
    }
    if (student.id) {
      const studentCgpa = Number(student.cgpa || 0);
      if (studentCgpa < drive.minCgpa) {
        reasons.push(`Minimum CGPA required is ${drive.minCgpa} (yours: ${studentCgpa}).`);
      }
      if (drive.eligibleDepartments.length > 0) {
        if (!student.department || !drive.eligibleDepartments.includes(student.department)) {
          reasons.push(`Department "${student.department || 'Not Specified'}" is not eligible.`);
        }
      }
    }

    return {
      eligible: reasons.length === 0,
      reasons
    };
  }

  daysUntil(dateStr: string): number {
    const target = new Date(dateStr).getTime();
    const now = Date.now();
    return Math.max(0, Math.ceil((target - now) / (1000 * 60 * 60 * 24)));
  }
}
