import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Student, Project, Certification, WorkExperience } from '../../../core/models';
import { AuthService } from '../../../core/auth/auth.service';
import { environment } from '../../../../environments/environment';

export interface StudentSkillItem {
  id: string;
  skillId: string;
  name: string;
  category: 'skill' | 'language' | 'framework' | 'tool';
}

export type SkillCategoryKey = 'skills' | 'programmingLanguages' | 'frameworks' | 'tools';

const CATEGORY_TO_DB: Record<SkillCategoryKey, 'skill' | 'language' | 'framework' | 'tool'> = {
  skills: 'skill',
  programmingLanguages: 'language',
  frameworks: 'framework',
  tools: 'tool'
};

function createEmptyStudent(): Student {
  return {
    id: '',
    studentId: '',
    name: '',
    email: '',
    phone: '',
    dob: '',
    address: '',
    university: environment.institutionName || 'Vivekananda Global University',
    course: '',
    department: '',
    specialization: '',
    semester: 1,
    cgpa: 0,
    tenthPercent: 0,
    twelfthPercent: 0,
    graduationYear: new Date().getFullYear(),
    skills: [],
    programmingLanguages: [],
    frameworks: [],
    tools: [],
    projects: [],
    certifications: [],
    workExperience: [],
    resumeUrl: undefined,
    profileCompletion: 50,
    placementStatus: 'not_placed',
    avatar: undefined
  };
}

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private readonly apiUrl = environment.apiUrl;

  readonly student = signal<Student>(createEmptyStudent());
  readonly skillItems = signal<StudentSkillItem[]>([]);
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly uploadingResume = signal<boolean>(false);
  readonly uploadingAvatar = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  readonly skillsByCategory = computed(() => {
    const items = this.skillItems();
    return {
      skills: items.filter(i => i.category === 'skill'),
      programmingLanguages: items.filter(i => i.category === 'language'),
      frameworks: items.filter(i => i.category === 'framework'),
      tools: items.filter(i => i.category === 'tool')
    };
  });

  private getStudentId(): string | null {
    return this.auth.currentUser()?.id || this.student().id || null;
  }

  getInitials(name: string): string {
    return (name || '')
      .split(' ')
      .filter(Boolean)
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'ST';
  }

  /**
   * Matches database recalculate_profile_completion() formula:
   * Base 50 + 15 (>=3 skills) + 15 (>=1 project) + 10 (>=1 certification) + 10 (resume uploaded)
   */
  calculateProfileCompletion(s: Student): number {
    const totalSkills =
      (s.skills?.length || 0) +
      (s.programmingLanguages?.length || 0) +
      (s.frameworks?.length || 0) +
      (s.tools?.length || 0);

    let score = 50;
    if (totalSkills >= 3) score += 15;
    if ((s.projects?.length || 0) >= 1) score += 15;
    if ((s.certifications?.length || 0) >= 1) score += 10;
    if (s.resumeUrl) score += 10;
    return Math.min(100, score);
  }

  async loadProfile(studentId?: string): Promise<void> {
    const id = studentId || this.getStudentId();
    if (!id) {
      this.error.set('No authenticated student session found.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      const data = await firstValueFrom(
        this.http.get<any>(`${this.apiUrl}/students/${id}`)
      );

      const rawSkills: any[] = Array.isArray(data.student_skills) ? data.student_skills : [];
      const mappedSkillItems: StudentSkillItem[] = rawSkills
        .filter(row => row?.skills?.name)
        .map(row => ({
          id: row.id,
          skillId: row.skill_id || row.skills.id,
          name: row.skills.name,
          category: (row.skills.category || 'skill') as StudentSkillItem['category']
        }));

      this.skillItems.set(mappedSkillItems);

      const projects: Project[] = (Array.isArray(data.student_projects) ? data.student_projects : []).map((p: any) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        technologies: Array.isArray(p.technologies) ? p.technologies : [],
        link: p.link || undefined
      }));

      const certifications: Certification[] = (Array.isArray(data.certifications) ? data.certifications : []).map((c: any) => ({
        id: c.id,
        name: c.name,
        organization: c.organization,
        issueDate: c.issue_date,
        credentialUrl: c.credential_url || undefined
      }));

      const workExperience: WorkExperience[] = (Array.isArray(data.experiences) ? data.experiences : []).map((e: any) => ({
        id: e.id,
        organization: e.organization,
        role: e.role,
        startDate: e.start_date,
        endDate: e.end_date || undefined,
        description: e.description
      }));

      const mappedStudent: Student = {
        id: data.id,
        studentId: data.student_id || '',
        name: data.name || '',
        email: data.email || '',
        phone: data.phone || '',
        dob: data.dob || '',
        address: data.address || '',
        university: data.university || environment.institutionName || 'Vivekananda Global University',
        course: data.course || '',
        department: data.department || '',
        specialization: data.specialization || '',
        semester: Number(data.semester ?? 1),
        cgpa: Number(data.cgpa ?? 0),
        tenthPercent: Number(data.tenth_percent ?? 0),
        twelfthPercent: Number(data.twelfth_percent ?? 0),
        graduationYear: Number(data.graduation_year ?? new Date().getFullYear()),
        skills: mappedSkillItems.filter(i => i.category === 'skill').map(i => i.name),
        programmingLanguages: mappedSkillItems.filter(i => i.category === 'language').map(i => i.name),
        frameworks: mappedSkillItems.filter(i => i.category === 'framework').map(i => i.name),
        tools: mappedSkillItems.filter(i => i.category === 'tool').map(i => i.name),
        projects,
        certifications,
        workExperience,
        resumeUrl: data.resume_url || undefined,
        profileCompletion: 50,
        placementStatus: data.placement_status || 'not_placed',
        avatar: data.avatar_url || undefined
      };

      mappedStudent.profileCompletion =
        data.profile_completion !== null && data.profile_completion !== undefined
          ? Number(data.profile_completion)
          : this.calculateProfileCompletion(mappedStudent);

      this.student.set(mappedStudent);
    } catch (err: any) {
      const msg = err?.error?.error || 'Failed to load profile from server';
      this.error.set(msg);
      throw err;
    } finally {
      this.loading.set(false);
    }
  }

  async updatePersonalInfo(data: { name?: string; phone?: string; address?: string; dob?: string }): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.patch(`${this.apiUrl}/students/${id}`, {
          name: data.name,
          phone: data.phone,
          address: data.address,
          ...(data.dob ? { dob: data.dob } : {})
        })
      );
      await this.loadProfile(id);
    } finally {
      this.saving.set(false);
    }
  }

  async updateAcademicInfo(data: {
    cgpa?: number;
    tenth_percent?: number;
    twelfth_percent?: number;
    semester?: number;
    course?: string;
    department?: string;
    specialization?: string;
    graduation_year?: number;
  }): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.patch(`${this.apiUrl}/students/${id}`, data)
      );
      await this.loadProfile(id);
    } finally {
      this.saving.set(false);
    }
  }

  async addSkill(categoryKey: SkillCategoryKey, skillName: string): Promise<void> {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.post(`${this.apiUrl}/students/${id}/skills`, {
          name: trimmed,
          category: CATEGORY_TO_DB[categoryKey]
        })
      );
      await this.loadProfile(id);
    } finally {
      this.saving.set(false);
    }
  }

  async removeSkill(skillLinkId: string): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.delete(`${this.apiUrl}/students/${id}/skills/${skillLinkId}`)
      );
      await this.loadProfile(id);
    } finally {
      this.saving.set(false);
    }
  }

  async addProject(project: Omit<Project, 'id'>): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.post(`${this.apiUrl}/students/${id}/projects`, project)
      );
      await this.loadProfile(id);
    } finally {
      this.saving.set(false);
    }
  }

  async deleteProject(projectId: string): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.delete(`${this.apiUrl}/students/${id}/projects/${projectId}`)
      );
      await this.loadProfile(id);
    } finally {
      this.saving.set(false);
    }
  }

  async addCertification(cert: Omit<Certification, 'id'>): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.post(`${this.apiUrl}/students/${id}/certifications`, cert)
      );
      await this.loadProfile(id);
    } finally {
      this.saving.set(false);
    }
  }

  async deleteCertification(certificationId: string): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.delete(`${this.apiUrl}/students/${id}/certifications/${certificationId}`)
      );
      await this.loadProfile(id);
    } finally {
      this.saving.set(false);
    }
  }

  async addWorkExperience(exp: Omit<WorkExperience, 'id'>): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.post(`${this.apiUrl}/students/${id}/experiences`, exp)
      );
      await this.loadProfile(id);
    } finally {
      this.saving.set(false);
    }
  }

  async deleteWorkExperience(experienceId: string): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.delete(`${this.apiUrl}/students/${id}/experiences/${experienceId}`)
      );
      await this.loadProfile(id);
    } finally {
      this.saving.set(false);
    }
  }

  async uploadResume(file: File): Promise<{ path: string; signedUrl: string | null }> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    const formData = new FormData();
    formData.append('resume', file);

    this.uploadingResume.set(true);
    try {
      const res = await firstValueFrom(
        this.http.post<{ path: string; signedUrl: string | null }>(
          `${this.apiUrl}/students/${id}/resume`,
          formData
        )
      );
      await this.loadProfile(id);
      return res;
    } finally {
      this.uploadingResume.set(false);
    }
  }

  async getResumeDownloadUrl(): Promise<string> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    const res = await firstValueFrom(
      this.http.get<{ signedUrl: string }>(`${this.apiUrl}/students/${id}/resume`)
    );
    return res.signedUrl;
  }

  async deleteResume(): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.uploadingResume.set(true);
    try {
      await firstValueFrom(this.http.delete(`${this.apiUrl}/students/${id}/resume`));
      await this.loadProfile(id);
    } finally {
      this.uploadingResume.set(false);
    }
  }

  async uploadAvatar(file: File): Promise<{ path: string; avatarUrl: string }> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    const formData = new FormData();
    formData.append('avatar', file);

    this.uploadingAvatar.set(true);
    try {
      const res = await firstValueFrom(
        this.http.post<{ path: string; avatarUrl: string }>(
          `${this.apiUrl}/students/${id}/avatar`,
          formData
        )
      );
      await this.loadProfile(id);
      return res;
    } finally {
      this.uploadingAvatar.set(false);
    }
  }

  async deleteAvatar(): Promise<void> {
    const id = this.getStudentId();
    if (!id) throw new Error('Student ID not available');

    this.uploadingAvatar.set(true);
    try {
      await firstValueFrom(this.http.delete(`${this.apiUrl}/students/${id}/avatar`));
      await this.loadProfile(id);
    } finally {
      this.uploadingAvatar.set(false);
    }
  }
}
