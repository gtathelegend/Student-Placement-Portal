import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ChartConfiguration } from 'chart.js';
import { AdminStats, Student, Application, Interview } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { mapApplicationFromApi } from '../../student/applications/applications.service';
import { mapInterviewFromApi } from '../../student/interviews/interviews.service';

const STATUS_COLORS: Record<string, string> = {
  'Applied': '#3B82F6',
  'Under Review': '#F59E0B',
  'Shortlisted': '#6366F1',
  'Interview Scheduled': '#8B5CF6',
  'Selected': '#16A34A',
  'Rejected': '#EF4444'
};

@Injectable({
  providedIn: 'root'
})
export class AdminDashboardService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly stats = signal<AdminStats>({
    totalStudents: 0,
    activeCompanies: 0,
    activeDrives: 0,
    totalApplications: 0,
    studentsPlaced: 0,
    placementPercentage: 0,
    avgPackage: 0,
    highestPackage: 0
  });

  readonly recentStudents = signal<Student[]>([]);
  readonly recentApplications = signal<Application[]>([]);
  readonly upcomingInterviews = signal<Interview[]>([]);
  readonly monthlyTrends = signal<Array<{ month: string; applications: number; offers: number }>>([]);
  readonly departmentPlacements = signal<Array<{ department: string; total: number; placed: number; percentage: number }>>([]);
  readonly companyPlacements = signal<Array<{ id: string; name: string; hires: number }>>([]);
  readonly statusCounts = signal<Record<string, number>>({});

  readonly applicationStatusData = computed(() => {
    const counts = this.statusCounts();
    return Object.entries(counts).map(([status, count]) => ({
      status,
      count,
      color: STATUS_COLORS[status] || '#64748B'
    }));
  });

  readonly monthlyTrendsChartData = computed<ChartConfiguration<'line'>['data']>(() => {
    const trends = this.monthlyTrends();
    return {
      labels: trends.map(d => d.month),
      datasets: [
        {
          data: trends.map(d => d.applications),
          label: 'Applications',
          borderColor: '#6366F1',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          tension: 0.3,
          pointBackgroundColor: '#6366F1',
          pointRadius: 4,
          fill: false
        },
        {
          data: trends.map(d => d.offers),
          label: 'Placements',
          borderColor: '#16A34A',
          backgroundColor: 'rgba(22, 163, 74, 0.1)',
          tension: 0.3,
          pointBackgroundColor: '#16A34A',
          pointRadius: 4,
          fill: false
        }
      ]
    };
  });

  readonly monthlyTrendsChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: { boxWidth: 12, font: { size: 11, family: 'Inter' } }
      }
    },
    scales: {
      x: { grid: { display: false } },
      y: { grid: { color: '#F1F5F9' }, beginAtZero: true }
    }
  };

  readonly applicationStatusChartData = computed<ChartConfiguration<'doughnut'>['data']>(() => {
    const list = this.applicationStatusData();
    return {
      labels: list.map(d => d.status),
      datasets: [
        {
          data: list.map(d => d.count),
          backgroundColor: list.map(d => d.color),
          borderWidth: 2,
          borderColor: '#FFFFFF'
        }
      ]
    };
  });

  readonly applicationStatusChartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '65%',
    plugins: {
      legend: { display: false }
    }
  };

  readonly departmentChartData = computed<ChartConfiguration<'bar'>['data']>(() => {
    const depts = this.departmentPlacements();
    return {
      labels: depts.map(d => d.department),
      datasets: [
        { data: depts.map(d => d.placed), label: 'Placed', backgroundColor: '#6366F1', borderRadius: 4 },
        { data: depts.map(d => d.total), label: 'Total', backgroundColor: '#E2E8F0', borderRadius: 4 }
      ]
    };
  });

  readonly departmentChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: { x: { grid: { display: false } }, y: { beginAtZero: true } }
  };

  readonly companyChartData = computed<ChartConfiguration<'bar'>['data']>(() => {
    const comps = this.companyPlacements().slice(0, 6);
    return {
      labels: comps.map(c => c.name),
      datasets: [
        { data: comps.map(c => c.hires), label: 'Hires', backgroundColor: '#16A34A', borderRadius: 4 }
      ]
    };
  });

  readonly companyChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: { x: { grid: { display: false } }, y: { beginAtZero: true } }
  };

  async loadDashboard(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const [statsRes, trendsRes, deptRes, compRes, studentsRes, appsRes, interviewsRes] = await Promise.all([
        firstValueFrom(this.http.get<any>(`${this.apiUrl}/reports/admin-stats`)),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/reports/monthly-trends`)),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/reports/department-placements`)),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/reports/company-placements`)),
        firstValueFrom(this.http.get<any>(`${this.apiUrl}/students?page=1&limit=5`)),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/applications`)),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/interviews?status=Scheduled`))
      ]);

      this.departmentPlacements.set(deptRes || []);
      this.companyPlacements.set(compRes || []);

      this.stats.set({
        totalStudents: statsRes.totalStudents || 0,
        activeCompanies: statsRes.activeCompanies ?? statsRes.totalCompanies ?? 0,
        activeDrives: statsRes.activeDrives ?? statsRes.totalDrives ?? 0,
        totalApplications: statsRes.totalApplications || 0,
        studentsPlaced: statsRes.placedStudents || 0,
        placementPercentage: statsRes.placementRate || 0,
        avgPackage: 0,
        highestPackage: 0
      });

      this.statusCounts.set(statsRes.statusCounts || {});
      this.monthlyTrends.set(trendsRes || []);

      const stuRows = Array.isArray(studentsRes?.data) ? studentsRes.data : [];
      this.recentStudents.set(
        stuRows.slice(0, 5).map((s: any) => ({
          id: s.id,
          studentId: s.student_id || '',
          name: s.name || '',
          email: s.email || '',
          phone: s.phone || '',
          dob: s.dob || '',
          address: s.address || '',
          university: s.university || '',
          course: s.course || '',
          department: s.department || '',
          specialization: s.specialization || '',
          semester: Number(s.semester ?? 1),
          cgpa: Number(s.cgpa ?? 0),
          tenthPercent: Number(s.tenth_percent ?? 0),
          twelfthPercent: Number(s.twelfth_percent ?? 0),
          graduationYear: Number(s.graduation_year ?? 2027),
          skills: [],
          programmingLanguages: [],
          frameworks: [],
          tools: [],
          projects: [],
          certifications: [],
          workExperience: [],
          profileCompletion: Number(s.profile_completion ?? 50),
          placementStatus: s.placement_status || 'not_placed'
        }))
      );

      this.recentApplications.set((appsRes || []).slice(0, 5).map(mapApplicationFromApi));
      this.upcomingInterviews.set((interviewsRes || []).slice(0, 5).map(mapInterviewFromApi));
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load admin dashboard');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }
}
