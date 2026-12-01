import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Application, ApplicationStatus, Student } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { mapApplicationFromApi } from '../../student/applications/applications.service';
import { mapStudentFromApi } from '../students/students.service';

export interface AdminApplicationItem extends Application {
  student?: Student;
}

@Injectable({
  providedIn: 'root'
})
export class AdminApplicationsService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly applications = signal<AdminApplicationItem[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly search = signal<string>('');
  readonly statusFilter = signal<string>('All');
  readonly bulkSelected = signal<string[]>([]);
  readonly bulkStatus = signal<ApplicationStatus>('Shortlisted');
  readonly updating = signal<boolean>(false);

  readonly statuses: ApplicationStatus[] = [
    'Applied',
    'Under Review',
    'Shortlisted',
    'Interview Scheduled',
    'Selected',
    'Rejected'
  ];

  readonly filteredApplications = computed(() => {
    const q = this.search().trim().toLowerCase();
    const status = this.statusFilter();

    return this.applications().filter(a => {
      if (
        q &&
        !a.companyName.toLowerCase().includes(q) &&
        !a.jobTitle.toLowerCase().includes(q) &&
        !(a.student && a.student.name.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (status !== 'All' && a.status !== status) {
        return false;
      }
      return true;
    });
  });

  async loadApplications(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const raw = await firstValueFrom(
        this.http.get<any[]>(`${this.apiUrl}/applications`)
      );
      this.applications.set(
        (raw || []).map(a => ({
          ...mapApplicationFromApi(a),
          student: a.profiles ? mapStudentFromApi(a.profiles) : undefined
        }))
      );
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load applications');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async updateStatus(id: string, status: ApplicationStatus, notes?: string): Promise<void> {
    this.updating.set(true);
    try {
      await firstValueFrom(
        this.http.patch(`${this.apiUrl}/applications/${id}/status`, {
          status,
          ...(notes !== undefined ? { notes } : {})
        })
      );
      await this.loadApplications();
    } finally {
      this.updating.set(false);
    }
  }

  async bulkUpdate(): Promise<number> {
    const selected = this.bulkSelected();
    const newStatus = this.bulkStatus();
    if (selected.length === 0) return 0;

    this.updating.set(true);
    try {
      await firstValueFrom(
        this.http.patch(`${this.apiUrl}/applications/bulk-status`, {
          applicationIds: selected,
          status: newStatus
        })
      );
      const count = selected.length;
      this.bulkSelected.set([]);
      await this.loadApplications();
      return count;
    } finally {
      this.updating.set(false);
    }
  }

  toggleBulk(id: string): void {
    this.bulkSelected.update(list =>
      list.includes(id) ? list.filter(x => x !== id) : [...list, id]
    );
  }

  toggleAllBulk(): void {
    const currentList = this.filteredApplications().map(a => a.id);
    if (this.bulkSelected().length === currentList.length) {
      this.bulkSelected.set([]);
    } else {
      this.bulkSelected.set(currentList);
    }
  }

  clearBulk(): void {
    this.bulkSelected.set([]);
  }
}
