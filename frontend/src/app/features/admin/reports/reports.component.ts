import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BaseChartDirective } from 'ng2-charts';
import { LucideAngularModule } from 'lucide-angular';
import { AdminReportsService } from './reports.service';
import { LpaPipe } from '../../../shared/pipes/lpa.pipe';

@Component({
  selector: 'app-admin-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, BaseChartDirective, LucideAngularModule, LpaPipe],
  template: `
    <div class="max-w-7xl mx-auto space-y-6">
      <!-- Header & Filters -->
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 class="page-title">Reports & Analytics</h2>
          <p class="text-slate-500 text-sm mt-1">Comprehensive placement statistics and insights.</p>
        </div>
        <div class="flex gap-2 flex-wrap items-center">
          <select [ngModel]="service.dateRange()" (ngModelChange)="service.dateRange.set($event)" class="input w-auto text-sm">
            <option value="2026-27">2026–27</option>
            <option value="2025-26">2025–26</option>
          </select>
          <select [ngModel]="service.deptFilter()" (ngModelChange)="service.deptFilter.set($event)" class="input w-auto text-sm">
            <option value="All">All Departments</option>
            <option value="CS">Computer Science</option>
            <option value="IT">Information Technology</option>
          </select>
        </div>
      </div>

      @if (service.loading()) {
        <div class="card p-12 text-center space-y-3">
          <lucide-icon name="loader" [size]="28" class="animate-spin text-indigo-600 mx-auto"></lucide-icon>
          <p class="text-sm text-slate-500">Loading analytics...</p>
        </div>
      } @else if (service.error()) {
        <div class="card p-8 text-center space-y-3 border-red-200 bg-red-50/40">
          <p class="text-sm font-medium text-red-700">{{ service.error() }}</p>
          <button type="button" (click)="reload()" class="btn-primary text-xs py-1.5 px-4">Retry</button>
        </div>
      }

      <!-- Key Metrics -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <!-- Overall Placement -->
        <div class="card p-5">
          <div class="flex items-start justify-between mb-2">
            <div class="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center">
              <lucide-icon name="award" [size]="16" class="text-indigo-600"></lucide-icon>
            </div>
            <lucide-icon name="trending-up" [size]="14" class="text-green-500"></lucide-icon>
          </div>
          <p class="text-2xl font-bold text-slate-900 font-heading">{{ service.stats().placementPercentage }}%</p>
          <p class="text-xs font-medium text-slate-600 mt-0.5">Overall Placement</p>
          <p class="text-xs text-slate-400 mt-0.5">Of registered students</p>
        </div>

        <!-- Students Placed -->
        <div class="card p-5">
          <div class="flex items-start justify-between mb-2">
            <div class="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center">
              <lucide-icon name="users" [size]="16" class="text-indigo-600"></lucide-icon>
            </div>
            <lucide-icon name="trending-up" [size]="14" class="text-green-500"></lucide-icon>
          </div>
          <p class="text-2xl font-bold text-slate-900 font-heading">{{ service.stats().studentsPlaced }}</p>
          <p class="text-xs font-medium text-slate-600 mt-0.5">Students Placed</p>
          <p class="text-xs text-slate-400 mt-0.5">Confirmed offers</p>
        </div>

        <!-- Average Package -->
        <div class="card p-5">
          <div class="flex items-start justify-between mb-2">
            <div class="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center">
              <lucide-icon name="trending-up" [size]="16" class="text-indigo-600"></lucide-icon>
            </div>
            <lucide-icon name="trending-up" [size]="14" class="text-green-500"></lucide-icon>
          </div>
          <p class="text-2xl font-bold text-slate-900 font-heading">{{ service.stats().avgPackage | lpa }}</p>
          <p class="text-xs font-medium text-slate-600 mt-0.5">Average Package</p>
          <p class="text-xs text-slate-400 mt-0.5">Across all companies</p>
        </div>

        <!-- Highest Package -->
        <div class="card p-5">
          <div class="flex items-start justify-between mb-2">
            <div class="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center">
              <lucide-icon name="award" [size]="16" class="text-indigo-600"></lucide-icon>
            </div>
            <lucide-icon name="trending-up" [size]="14" class="text-green-500"></lucide-icon>
          </div>
          <p class="text-2xl font-bold text-slate-900 font-heading">{{ service.stats().highestPackage | lpa }}</p>
          <p class="text-xs font-medium text-slate-600 mt-0.5">Highest Package</p>
          <p class="text-xs text-slate-400 mt-0.5">Google – SE role</p>
        </div>
      </div>

      <!-- Tables Section -->
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <!-- Department Table -->
        <div class="card overflow-hidden">
          <div class="p-5 border-b border-slate-100">
            <h3 class="section-title">Department-wise Placement Report</h3>
          </div>
          <table class="w-full">
            <thead class="bg-slate-50 border-b border-slate-100">
              <tr>
                <th class="table-th">Department</th>
                <th class="table-th text-right">Total</th>
                <th class="table-th text-right">Placed</th>
                <th class="table-th text-right">%</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50">
              @for (d of service.departmentData(); track d.department) {
                <tr class="hover:bg-slate-50 transition-colors">
                  <td class="table-td font-medium text-slate-900">{{ d.department }}</td>
                  <td class="table-td text-right text-slate-600">{{ d.total }}</td>
                  <td class="table-td text-right text-green-600 font-semibold">{{ d.placed }}</td>
                  <td class="table-td text-right">
                    <div class="flex items-center justify-end gap-2">
                      <div class="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div class="bg-indigo-600 h-1.5 rounded-full" [style.width.%]="d.percentage"></div>
                      </div>
                      <span class="text-xs font-medium text-slate-700">{{ d.percentage }}%</span>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Company Table -->
        <div class="card overflow-hidden">
          <div class="p-5 border-b border-slate-100">
            <h3 class="section-title">Company-wise Placements</h3>
          </div>
          <table class="w-full">
            <thead class="bg-slate-50 border-b border-slate-100">
              <tr>
                <th class="table-th">Company</th>
                <th class="table-th text-right">Placed</th>
                <th class="table-th text-right">Package</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50">
              @for (c of sortedCompanyData; track c.company) {
                <tr class="hover:bg-slate-50 transition-colors">
                  <td class="table-td font-medium text-slate-900">{{ c.company }}</td>
                  <td class="table-td text-right text-green-600 font-semibold">{{ c.placements }}</td>
                  <td class="table-td text-right text-indigo-700 font-semibold">{{ c.package | lpa }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Charts Section: Line & Doughnut -->
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div class="card p-5 xl:col-span-2">
          <h3 class="section-title mb-4">Monthly Placement Trends</h3>
          <div class="h-60 relative w-full">
            <canvas
              baseChart
              [data]="service.monthlyTrendsChartData()"
              [options]="service.monthlyTrendsChartOptions"
              type="line">
            </canvas>
          </div>
        </div>

        <div class="card p-5">
          <h3 class="section-title mb-4">Application Status</h3>
          <div class="h-40 relative w-full">
            <canvas
              baseChart
              [data]="service.applicationStatusChartData()"
              [options]="service.applicationStatusChartOptions"
              type="doughnut">
            </canvas>
          </div>
          <div class="space-y-1.5 mt-3">
            @for (item of service.applicationStatusList(); track item.status) {
              <div class="flex items-center justify-between text-xs">
                <span class="flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full" [style.backgroundColor]="item.color"></span>
                  <span class="text-slate-600">{{ item.status }}</span>
                </span>
                <span class="font-medium text-slate-700">{{ item.count }}</span>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Company-wise Placement & Packages Bar Chart -->
      <div class="card p-5">
        <h3 class="section-title mb-4">Company-wise Placement & Packages</h3>
        <div class="h-64 relative w-full">
          <canvas
            baseChart
            [data]="service.companyWiseChartData()"
            [options]="service.companyWiseChartOptions"
            type="bar">
          </canvas>
        </div>
      </div>
    </div>
  `
})
export class ReportsComponent implements OnInit {
  readonly service = inject(AdminReportsService);

  ngOnInit(): void {
    this.reload();
  }

  async reload(): Promise<void> {
    try {
      await this.service.loadReports();
    } catch {
      // Handled via service.error()
    }
  }

  get sortedCompanyData() {
    return [...this.service.companyData()].sort((a, b) => b.placements - a.placements);
  }
}
