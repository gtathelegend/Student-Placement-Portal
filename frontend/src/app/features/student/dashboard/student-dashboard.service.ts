import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Student, PlacementDrive, Application, Interview, Announcement } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { ProfileService } from '../profile/profile.service';
import { PlacementDrivesService } from '../placement-drives/placement-drives.service';
import { ApplicationsService } from '../applications/applications.service';

@Injectable({
  providedIn: 'root'
})
export class StudentDashboardService {
  private http = inject(HttpClient);
  private profileService = inject(ProfileService);
  private drivesService = inject(PlacementDrivesService);
  private applicationsService = inject(ApplicationsService);
  private readonly apiUrl = environment.apiUrl;

  readonly student = computed<Student>(() => this.profileService.student());
  readonly placementDrives = computed<PlacementDrive[]>(() =>
    this.drivesService.drives().filter(d => this.drivesService.checkEligibility(d).eligible)
  );
  readonly applications = computed<Application[]>(() => this.applicationsService.applications());
  readonly interviews = signal<Interview[]>([]);
  readonly announcements = signal<Announcement[]>([]);
  readonly unreadNotificationsCount = signal<number>(0);

  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly stats = computed(() => {
    const apps = this.applications();
    const drives = this.placementDrives();
    const shortlistedCount = apps.filter(
      a => a.status === 'Shortlisted' || a.status === 'Interview Scheduled'
    ).length;
    const scheduledInterviews = this.interviews().filter(i => i.status === 'Scheduled').length;

    return {
      availableOpportunities: drives.length,
      applicationsSubmitted: apps.length,
      shortlisted: shortlistedCount,
      upcomingInterviews: scheduledInterviews
    };
  });

  readonly missingProfileItems = computed<string[]>(() => {
    const s = this.student();
    const missing: string[] = [];
    const totalSkills =
      (s.skills?.length || 0) +
      (s.programmingLanguages?.length || 0) +
      (s.frameworks?.length || 0) +
      (s.tools?.length || 0);

    if (totalSkills < 3) missing.push('At least 3 skills');
    if ((s.projects?.length || 0) < 1) missing.push('At least 1 project');
    if ((s.certifications?.length || 0) < 1) missing.push('At least 1 certification');
    if (!s.resumeUrl) missing.push('Resume PDF/DOCX');
    return missing;
  });

  async loadDashboard(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    try {
      const [, , , rawInterviews, rawAnnouncements, rawNotifs] = await Promise.all([
        this.profileService.loadProfile(),
        this.drivesService.loadDrives(true),
        this.applicationsService.loadMyApplications(),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/interviews/my`)),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/announcements`)),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/notifications?unreadOnly=true`))
      ]);

      this.interviews.set(
        (rawInterviews || []).map((i: any) => {
          const drive = i.applications?.placement_drives || {};
          const company = drive.companies || {};
          return {
            id: i.id,
            applicationId: i.application_id,
            studentId: i.student_id,
            studentName: this.student().name,
            companyName: company.name || 'Company',
            jobTitle: drive.job_title || 'Role',
            round: i.round,
            date: i.date,
            time: i.time,
            mode: i.mode || 'Online',
            meetingLink: i.meeting_link || undefined,
            venue: i.venue || undefined,
            status: i.status || 'Scheduled',
            feedback: i.feedback || undefined
          };
        })
      );

      this.announcements.set(
        (rawAnnouncements || []).map((a: any) => ({
          id: a.id,
          title: a.title,
          content: a.content,
          category: a.category || 'General',
          priority: a.priority || 'Medium',
          publishedAt: a.published_at || a.created_at,
          author: a.author || 'Placement Office',
          targetAudience: a.target_audience || 'All'
        }))
      );

      this.unreadNotificationsCount.set((rawNotifs || []).length);
    } catch (err: any) {
      this.errorMessage.set(err?.error?.error || 'Failed to load dashboard data from server');
      throw err;
    } finally {
      this.isLoading.set(false);
    }
  }

  daysUntil(dateString: string): number {
    const date = new Date(dateString);
    const now = new Date();
    const diff = date.getTime() - now.getTime();
    return Math.max(0, Math.ceil(diff / 86400000));
  }

  async applyToDrive(driveId: string): Promise<void> {
    await this.drivesService.applyToDrive(driveId);
    await this.applicationsService.loadMyApplications();
  }
}
