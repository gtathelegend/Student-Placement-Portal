import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AdminStudentsService } from './students.service';
import { Student } from '../../../core/models';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-students',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div class="max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200">
      <!-- Header -->
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 class="page-title">Student Management</h2>
          <p class="text-slate-500 text-sm mt-1">{{ studentsService.total() }} students registered</p>
        </div>
        <div class="flex gap-2">
          <button (click)="exportCSV()" class="btn-secondary text-sm gap-1.5 shadow-sm">
            <lucide-icon name="download" [size]="14"></lucide-icon>
            <span>Export CSV</span>
          </button>
          <button (click)="reload()" class="btn-primary text-sm gap-1.5 shadow-sm">
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <!-- Filters -->
      <div class="card p-4 flex flex-col sm:flex-row gap-3">
        <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex-1 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
          <lucide-icon name="search" [size]="15" class="text-slate-400"></lucide-icon>
          <input
            type="text"
            placeholder="Search by name or student ID..."
            [ngModel]="studentsService.search()"
            (ngModelChange)="studentsService.setSearch($event)"
            class="bg-transparent text-sm placeholder-slate-400 outline-none flex-1 text-slate-800"
          />
        </div>

        <select
          [ngModel]="studentsService.deptFilter()"
          (ngModelChange)="studentsService.setDeptFilter($event)"
          class="input w-auto text-sm">
          @for (d of studentsService.departments; track d) {
            <option [value]="d">{{ d === 'All' ? 'All Departments' : d }}</option>
          }
        </select>

        <select
          [ngModel]="studentsService.yearFilter()"
          (ngModelChange)="studentsService.setYearFilter($event)"
          class="input w-auto text-sm">
          @for (y of studentsService.gradYears; track y) {
            <option [value]="y">{{ y === 'All' ? 'All Years' : y }}</option>
          }
        </select>
      </div>

      <!-- Table -->
      <div class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-slate-50 border-b border-slate-100">
              <tr>
                <th class="table-th">Student</th>
                <th class="table-th hidden sm:table-cell">Student ID</th>
                <th class="table-th hidden md:table-cell">Department</th>
                <th class="table-th hidden lg:table-cell">CGPA</th>
                <th class="table-th hidden xl:table-cell">Grad Year</th>
                <th class="table-th">Status</th>
                <th class="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50">
              @if (studentsService.loading()) {
                <tr>
                  <td colspan="7" class="py-12 text-center text-sm text-slate-400">Loading students...</td>
                </tr>
              } @else if (studentsService.error()) {
                <tr>
                  <td colspan="7" class="py-12 text-center space-y-2">
                    <p class="text-sm text-red-600 font-medium">{{ studentsService.error() }}</p>
                    <button type="button" (click)="reload()" class="btn-primary text-xs py-1.5 px-4">Retry</button>
                  </td>
                </tr>
              } @else if (paginated().length === 0) {
                <tr>
                  <td colspan="7" class="py-12 text-center text-sm text-slate-400">No students found matching your filters</td>
                </tr>
              } @else {
                @for (student of paginated(); track student.id) {
                  <tr class="hover:bg-slate-50/50 transition-colors">
                    <td class="table-td">
                      <div class="flex items-center gap-2.5">
                        <div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-700 flex-shrink-0">
                          {{ student.name[0] }}
                        </div>
                        <div>
                          <p class="text-sm font-medium text-slate-900">{{ student.name }}</p>
                          <p class="text-xs text-slate-400 sm:hidden">{{ student.studentId }}</p>
                          <p class="text-xs text-slate-400 md:hidden">{{ student.department }}</p>
                        </div>
                      </div>
                    </td>
                    <td class="table-td hidden sm:table-cell text-xs font-mono text-slate-600">{{ student.studentId }}</td>
                    <td class="table-td hidden md:table-cell text-sm text-slate-600">{{ student.department }}</td>
                    <td class="table-td hidden lg:table-cell">
                      <span class="font-semibold text-indigo-700">{{ student.cgpa }}</span>
                    </td>
                    <td class="table-td hidden xl:table-cell text-slate-600">{{ student.graduationYear }}</td>
                    <td class="table-td">
                      <span class="badge" [ngClass]="getPlacementBadgeClass(student.placementStatus)">
                        {{ student.placementStatus.replace('_', ' ') }}
                      </span>
                    </td>
                    <td class="table-td text-right">
                      <div class="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          (click)="viewStudent.set(student)"
                          class="btn-ghost text-xs py-1 px-2 gap-1 text-indigo-600 hover:text-indigo-800">
                          <lucide-icon name="eye" [size]="12"></lucide-icon> View
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        @if (totalPages() > 1) {
          <div class="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p class="text-xs text-slate-500">
              Showing {{ (page() - 1) * pageSize + 1 }}–{{ getUpperBound() }} of {{ filtered().length }}
            </p>
            <div class="flex items-center gap-1">
              <button
                type="button"
                (click)="studentsService.setPage(page() - 1)"
                [disabled]="page() === 1"
                class="btn-ghost text-xs py-1 px-2 disabled:opacity-40">
                <lucide-icon name="chevron-left" [size]="14"></lucide-icon>
              </button>
              @for (p of pageNumbers(); track p) {
                <button
                  type="button"
                  (click)="studentsService.setPage(p)"
                  class="w-7 h-7 rounded-lg text-xs font-medium transition-colors"
                  [ngClass]="p === page() ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'">
                  {{ p }}
                </button>
              }
              <button
                type="button"
                (click)="studentsService.setPage(page() + 1)"
                [disabled]="page() === totalPages()"
                class="btn-ghost text-xs py-1 px-2 disabled:opacity-40">
                <lucide-icon name="chevron-right" [size]="14"></lucide-icon>
              </button>
            </div>
          </div>
        }
      </div>

      <!-- Add Student Modal -->
      @if (showAddModal()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" (click)="onBackdropClick($event, 'add')">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div class="flex items-center justify-between mb-5">
              <h3 class="font-bold text-slate-900 font-heading text-lg">Add New Student</h3>
              <button type="button" (click)="showAddModal.set(false)" class="text-slate-400 hover:text-slate-600">
                <lucide-icon name="x" [size]="18"></lucide-icon>
              </button>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div class="col-span-2">
                <label class="label">Full Name *</label>
                <input [(ngModel)]="newStudent.name" placeholder="e.g. Rahul Sharma" class="input text-sm" />
              </div>
              <div>
                <label class="label">University Email *</label>
                <input [(ngModel)]="newStudent.email" type="email" placeholder="student@vgu.edu.in" class="input text-sm" />
              </div>
              <div>
                <label class="label">Student ID *</label>
                <input [(ngModel)]="newStudent.studentId" placeholder="24CSA2BC..." class="input text-sm" />
              </div>
              <div>
                <label class="label">Department</label>
                <select [(ngModel)]="newStudent.department" class="input text-sm">
                  @for (d of studentsService.departments.slice(1); track d) {
                    <option [value]="d">{{ d }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="label">Course</label>
                <input [(ngModel)]="newStudent.course" placeholder="BCA / B.Tech" class="input text-sm" />
              </div>
              <div>
                <label class="label">CGPA</label>
                <input [(ngModel)]="newStudent.cgpa" type="number" step="0.1" min="0" max="10" placeholder="8.5" class="input text-sm" />
              </div>
              <div>
                <label class="label">Graduation Year</label>
                <input [(ngModel)]="newStudent.graduationYear" type="number" placeholder="2027" class="input text-sm" />
              </div>
            </div>

            <div class="flex gap-3 mt-6">
              <button type="button" (click)="showAddModal.set(false)" class="btn-secondary flex-1 justify-center">Cancel</button>
              <button type="button" (click)="saveNewStudent()" [disabled]="addLoading()" class="btn-primary flex-1 justify-center gap-1.5">
                @if (addLoading()) {
                  <lucide-icon name="loader" [size]="14" class="animate-spin"></lucide-icon>
                  <span>Adding...</span>
                } @else {
                  <lucide-icon name="check" [size]="14"></lucide-icon>
                  <span>Add Student</span>
                }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- View Student Modal -->
      @if (viewStudent(); as student) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" (click)="onBackdropClick($event, 'view')">
          <div class="bg-white rounded-2xl shadow-modal w-full max-w-md p-6 animate-in zoom-in-95 duration-150">
            <div class="flex items-center justify-between mb-5">
              <h3 class="font-bold text-slate-900 font-heading text-lg">Student Profile</h3>
              <button type="button" (click)="viewStudent.set(null)" class="text-slate-400 hover:text-slate-600">
                <lucide-icon name="x" [size]="18"></lucide-icon>
              </button>
            </div>

            <div class="text-center mb-5">
              <div class="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-xl font-bold text-indigo-700 mx-auto mb-2 shadow-sm">
                {{ student.name[0] }}
              </div>
              <p class="font-semibold text-slate-900 text-base">{{ student.name }}</p>
              <p class="text-xs text-slate-500 font-mono">{{ student.studentId }}</p>
            </div>

            <div class="grid grid-cols-2 gap-3 text-sm bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <p class="text-xs text-slate-400 font-medium">Email</p>
                <p class="font-medium text-slate-900 text-xs truncate" [title]="student.email">{{ student.email }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-400 font-medium">Department</p>
                <p class="font-medium text-slate-900 text-xs">{{ student.department }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-400 font-medium">Course</p>
                <p class="font-medium text-slate-900 text-xs">{{ student.course }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-400 font-medium">CGPA</p>
                <p class="font-semibold text-indigo-700 text-xs">{{ student.cgpa }} / 10</p>
              </div>
              <div>
                <p class="text-xs text-slate-400 font-medium">Semester</p>
                <p class="font-medium text-slate-900 text-xs">Semester {{ student.semester }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-400 font-medium">Grad Year</p>
                <p class="font-medium text-slate-900 text-xs">{{ student.graduationYear }}</p>
              </div>
            </div>

            <div class="mt-4 flex justify-end">
              <button type="button" (click)="viewStudent.set(null)" class="btn-secondary text-xs py-1.5 px-4">
                Close
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class StudentsComponent implements OnInit {
  studentsService = inject(AdminStudentsService);
  private toast = inject(ToastService);

  readonly filtered = this.studentsService.filteredStudents;
  readonly paginated = this.studentsService.paginatedStudents;
  readonly page = this.studentsService.page;
  readonly totalPages = this.studentsService.totalPages;
  readonly pageSize = this.studentsService.pageSize;

  showAddModal = signal(false);
  viewStudent = signal<Student | null>(null);
  addLoading = signal(false);

  newStudent = {
    name: '',
    email: '',
    studentId: '',
    department: 'Computer Science',
    course: 'BCA',
    cgpa: '',
    graduationYear: '2027'
  };

  ngOnInit(): void {
    this.reload();
  }

  async reload(): Promise<void> {
    try {
      await this.studentsService.loadStudents();
    } catch {
      // Handled via studentsService.error()
    }
  }

  getUpperBound(): number {
    return Math.min(this.page() * this.pageSize, this.studentsService.total());
  }

  pageNumbers(): number[] {
    return Array.from({ length: this.totalPages() }, (_, i) => i + 1);
  }

  getPlacementBadgeClass(status: string): string {
    switch (status) {
      case 'placed':
        return 'badge-success';
      case 'shortlisted':
        return 'badge-warning';
      case 'applied':
        return 'badge-info';
      default:
        return 'badge-slate';
    }
  }

  async exportCSV(): Promise<void> {
    try {
      await this.studentsService.exportCSV();
      this.toast.success('Student list exported to CSV!');
    } catch (err: any) {
      this.toast.error(err?.error?.error || 'Failed to export CSV');
    }
  }

  openAddModal(): void {
    this.showAddModal.set(true);
  }

  saveNewStudent(): void {
    this.toast.info('Students register directly via the registration portal.');
    this.showAddModal.set(false);
  }

  onBackdropClick(event: MouseEvent, target: 'add' | 'view'): void {
    if (event.target === event.currentTarget) {
      if (target === 'add') this.showAddModal.set(false);
      if (target === 'view') this.viewStudent.set(null);
    }
  }
}
