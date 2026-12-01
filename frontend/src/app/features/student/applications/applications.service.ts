import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Application, ApplicationStatus, ApplicationTimeline } from '../../../core/models';
import { environment } from '../../../../environments/environment';

export function mapApplicationFromApi(a: any): Application {
  const drive = a.placement_drives || {};
  const company = drive.companies || {};
  const historyRows: any[] = Array.isArray(a.application_status_history) ? a.application_status_history : [];

  const sortedHistory = [...historyRows].sort(
    (x, y) => new Date(x.created_at || 0).getTime() - new Date(y.created_at || 0).getTime()
  );

  const timeline: ApplicationTimeline[] = sortedHistory.length > 0
    ? sortedHistory.map((h, idx) => ({
        stage: h.stage || h.new_status || 'Status Update',
        date: h.created_at || undefined,
        status: idx === sortedHistory.length - 1 && a.status !== 'Selected' && a.status !== 'Rejected'
          ? 'current'
          : 'completed'
      }))
    : [
        {
          stage: 'Application Submitted',
          date: a.applied_date || a.created_at,
          status: a.status === 'Applied' ? 'current' : 'completed'
        }
      ];

  return {
    id: a.id,
    studentId: a.student_id,
    driveId: a.drive_id,
    companyName: company.name || 'Company',
    jobTitle: drive.job_title || 'Role',
    appliedDate: a.applied_date || a.created_at,
    status: (a.status || 'Applied') as ApplicationStatus,
    lastUpdated: a.last_updated || a.updated_at || a.applied_date,
    timeline,
    notes: a.notes || undefined
  };
}

@Injectable({
  providedIn: 'root'
})
export class ApplicationsService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly applications = signal<Application[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly search = signal<string>('');
  readonly statusFilter = signal<string>('All');
  readonly sortBy = signal<string>('date_desc');
  readonly selectedApp = signal<Application | null>(null);

  readonly statuses: ApplicationStatus[] = [
    'Applied',
    'Under Review',
    'Shortlisted',
    'Interview Scheduled',
    'Selected',
    'Rejected'
  ];

  readonly counts = computed(() => {
    const list = this.applications();
    return {
      total: list.length,
      underReview: list.filter(a => a.status === 'Under Review').length,
      shortlisted: list.filter(a => a.status === 'Shortlisted' || a.status === 'Interview Scheduled').length,
      selected: list.filter(a => a.status === 'Selected').length
    };
  });

  readonly filteredApplications = computed(() => {
    const q = this.search().trim().toLowerCase();
    const status = this.statusFilter();
    const sort = this.sortBy();

    return this.applications()
      .filter(a => {
        if (q && !a.companyName.toLowerCase().includes(q) && !a.jobTitle.toLowerCase().includes(q)) {
          return false;
        }
        if (status !== 'All' && a.status !== status) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === 'date_desc') {
          return new Date(b.appliedDate).getTime() - new Date(a.appliedDate).getTime();
        }
        if (sort === 'date_asc') {
          return new Date(a.appliedDate).getTime() - new Date(b.appliedDate).getTime();
        }
        return a.companyName.localeCompare(b.companyName);
      });
  });

  async loadMyApplications(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const raw = await firstValueFrom(
        this.http.get<any[]>(`${this.apiUrl}/applications/my`)
      );
      this.applications.set((raw || []).map(mapApplicationFromApi));
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load your applications');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async fetchApplicationById(id: string): Promise<Application> {
    const raw = await firstValueFrom(
      this.http.get<any>(`${this.apiUrl}/applications/${id}`)
    );
    const mapped = mapApplicationFromApi(raw);
    this.selectedApp.set(mapped);
    return mapped;
  }

  selectApp(app: Application | null): void {
    this.selectedApp.set(app);
  }
}
