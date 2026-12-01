import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ChartConfiguration } from 'chart.js';
import { AdminStats } from '../../../core/models';
import { environment } from '../../../../environments/environment';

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
export class AdminReportsService {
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

  readonly departmentData = signal<Array<{ department: string; total: number; placed: number; percentage: number }>>([]);
  readonly companyData = signal<Array<{ company: string; placements: number; package: number }>>([]);
  readonly monthlyTrends = signal<Array<{ month: string; applications: number; offers: number }>>([]);
  readonly statusCounts = signal<Record<string, number>>({});
  readonly dateRange = signal<string>('2026-27');
  readonly deptFilter = signal<string>('All');

  readonly applicationStatusList = computed(() => {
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
          backgroundColor: 'rgba(99, 102, 241, 0.05)',
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: '#6366F1',
          borderWidth: 2.5,
          fill: true
        },
        {
          data: trends.map(d => d.offers),
          label: 'Placements',
          borderColor: '#16A34A',
          backgroundColor: 'rgba(22, 163, 74, 0.05)',
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: '#16A34A',
          borderWidth: 2.5,
          fill: true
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
        labels: { boxWidth: 10, font: { size: 11, family: 'Inter' } }
      }
    },
    scales: {
      x: { grid: { display: false } },
      y: { grid: { color: '#F1F5F9' }, beginAtZero: true }
    }
  };

  readonly applicationStatusChartData = computed<ChartConfiguration<'doughnut'>['data']>(() => {
    const list = this.applicationStatusList();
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
    cutout: '60%',
    plugins: { legend: { display: false } }
  };

  readonly companyWiseChartData = computed<ChartConfiguration<'bar'>['data']>(() => {
    const comps = this.companyData().slice(0, 8);
    return {
      labels: comps.map(c => c.company),
      datasets: [
        {
          data: comps.map(c => c.placements),
          label: 'Placements',
          backgroundColor: '#6366F1',
          borderRadius: 4
        }
      ]
    };
  });

  readonly companyWiseChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    scales: { x: { grid: { display: false } }, y: { beginAtZero: true } }
  };

  async loadReports(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const [statsRes, deptRes, trendsRes, compRes] = await Promise.all([
        firstValueFrom(this.http.get<any>(`${this.apiUrl}/reports/admin-stats`)),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/reports/department-placements`)),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/reports/monthly-trends`)),
        firstValueFrom(this.http.get<any[]>(`${this.apiUrl}/reports/company-placements`))
      ]);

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
      this.departmentData.set(deptRes || []);
      this.monthlyTrends.set(trendsRes || []);
      this.companyData.set(
        (compRes || []).map((c: any) => ({
          company: c.name,
          placements: c.hires || 0,
          package: 0
        }))
      );
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load placement reports');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }
}
