import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Student } from '../../../core/models';
import { environment } from '../../../../environments/environment';

export function mapStudentFromApi(s: any): Student {
  return {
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
    resumeUrl: s.resume_url || undefined,
    profileCompletion: Number(s.profile_completion ?? 50),
    placementStatus: s.placement_status || 'not_placed',
    avatar: s.avatar_url || undefined
  };
}

@Injectable({
  providedIn: 'root'
})
export class AdminStudentsService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly students = signal<Student[]>([]);
  readonly total = signal<number>(0);
  readonly totalPages = signal<number>(1);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly search = signal<string>('');
  readonly deptFilter = signal<string>('All');
  readonly yearFilter = signal<string>('All');
  readonly page = signal<number>(1);
  readonly pageSize = 8;

  readonly departments = ['All', 'Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil'];
  readonly gradYears = ['All', '2025', '2026', '2027', '2028'];

  readonly filteredStudents = computed(() => this.students());
  readonly paginatedStudents = computed(() => this.students());

  async loadStudents(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      let params = new HttpParams()
        .set('page', String(this.page()))
        .set('limit', String(this.pageSize));

      if (this.deptFilter() !== 'All') {
        params = params.set('department', this.deptFilter());
      }
      if (this.yearFilter() !== 'All') {
        params = params.set('graduationYear', this.yearFilter());
      }
      if (this.search().trim()) {
        params = params.set('search', this.search().trim());
      }

      const res = await firstValueFrom(
        this.http.get<{ data: any[]; pagination: { total: number; totalPages: number } }>(
          `${this.apiUrl}/students`,
          { params }
        )
      );

      this.students.set((res.data || []).map(mapStudentFromApi));
      this.total.set(res.pagination?.total || 0);
      this.totalPages.set(Math.max(1, res.pagination?.totalPages || 1));
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Failed to load students');
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async fetchStudentById(id: string): Promise<Student> {
    const raw = await firstValueFrom(
      this.http.get<any>(`${this.apiUrl}/students/${id}`)
    );
    return mapStudentFromApi(raw);
  }

  async updateStudent(id: string, updates: Record<string, any>): Promise<void> {
    await firstValueFrom(
      this.http.patch(`${this.apiUrl}/students/${id}`, updates)
    );
    await this.loadStudents();
  }

  setSearch(val: string): void {
    this.search.set(val);
    this.page.set(1);
    this.loadStudents().catch(() => {});
  }

  setDeptFilter(val: string): void {
    this.deptFilter.set(val);
    this.page.set(1);
    this.loadStudents().catch(() => {});
  }

  setYearFilter(val: string): void {
    this.yearFilter.set(val);
    this.page.set(1);
    this.loadStudents().catch(() => {});
  }

  setPage(p: number): void {
    this.page.set(p);
    this.loadStudents().catch(() => {});
  }

  async exportCSV(): Promise<void> {
    const blob = await firstValueFrom(
      this.http.get(`${this.apiUrl}/students/export/csv`, { responseType: 'blob' })
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students-export.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
}
