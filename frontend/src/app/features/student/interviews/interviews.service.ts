import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Interview } from '../../../core/models';
import { environment } from '../../../../environments/environment';

export function mapInterviewFromApi(i: any): Interview {
  const drive = i.applications?.placement_drives || {};
  const company = drive.companies || {};
  return {
    id: i.id,
    applicationId: i.application_id,
    studentId: i.student_id,
    studentName: '',
    companyName: company.name || 'Company',
    jobTitle: drive.job_title || 'Role',
    round: i.round || '',
    date: i.date,
    time: i.time || '',
    mode: i.mode || 'Online',
    meetingLink: i.meeting_link || undefined,
    venue: i.venue || undefined,
    status: i.status || 'Scheduled',
    feedback: i.feedback || undefined
  };
}

@Injectable({
  providedIn: 'root'
})
export class InterviewsService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly myInterviews = signal<Interview[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly view = signal<'list' | 'calendar'>('list');
  readonly selected = signal<Interview | null>(null);

  readonly upcoming = computed(() =>
    this.myInterviews().filter(i => i.status === 'Scheduled' || i.status === 'Rescheduled')
  );

  readonly completed = computed(() =>
    this.myInterviews().filter(i => i.status === 'Completed')
  );

  async loadMyInterviews(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const raw = await firstValueFrom(
        this.http.get<any[]>(`${this.apiUrl}/interviews/my`)
      );
      this.myInterviews.set((raw || []).map(mapInterviewFromApi));
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load your interviews');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async fetchInterviewById(id: string): Promise<Interview> {
    const raw = await firstValueFrom(
      this.http.get<any>(`${this.apiUrl}/interviews/${id}`)
    );
    const mapped = mapInterviewFromApi(raw);
    this.selected.set(mapped);
    return mapped;
  }

  setView(mode: 'list' | 'calendar'): void {
    this.view.set(mode);
  }

  selectInterview(interview: Interview | null): void {
    this.selected.set(interview);
  }

  statusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      'Scheduled': 'badge-info',
      'Completed': 'badge-success',
      'Cancelled': 'badge-danger',
      'Rescheduled': 'badge-warning'
    };
    return map[status] || 'badge-slate';
  }
}
