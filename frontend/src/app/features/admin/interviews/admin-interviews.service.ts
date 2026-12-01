import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Interview } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { mapInterviewFromApi } from '../../student/interviews/interviews.service';

@Injectable({
  providedIn: 'root'
})
export class AdminInterviewsService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly interviews = signal<Interview[]>([]);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly upcoming = computed(() =>
    this.interviews().filter(i => i.status === 'Scheduled' || i.status === 'Rescheduled')
  );

  readonly completed = computed(() =>
    this.interviews().filter(i => i.status === 'Completed')
  );

  async loadInterviews(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const raw = await firstValueFrom(
        this.http.get<any[]>(`${this.apiUrl}/interviews`)
      );
      this.interviews.set(
        (raw || []).map(i => ({
          ...mapInterviewFromApi(i),
          studentName: i.applications?.profiles?.name || 'Student'
        }))
      );
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load interviews');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async scheduleInterview(payload: {
    applicationId: string;
    round: string;
    date: string;
    time: string;
    mode: Interview['mode'];
    meetingLink?: string;
    venue?: string;
    feedback?: string;
  }): Promise<void> {
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/interviews`, payload)
    );
    await this.loadInterviews();
  }

  async updateInterview(id: string, updates: Record<string, any>): Promise<void> {
    await firstValueFrom(
      this.http.patch(`${this.apiUrl}/interviews/${id}`, updates)
    );
    await this.loadInterviews();
  }

  statusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      Scheduled: 'badge-info',
      Completed: 'badge-success',
      Cancelled: 'badge-danger',
      Rescheduled: 'badge-warning'
    };
    return map[status] || 'badge-slate';
  }
}
