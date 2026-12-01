import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProfileService } from './profile.service';
import { AuthService } from '../../../core/auth/auth.service';
import { environment } from '../../../../environments/environment';

describe('ProfileService', () => {
  let service: ProfileService;
  let httpMock: HttpTestingController;
  const mockStudentId = 'stu-uuid-123';
  const apiUrl = environment.apiUrl;

  const mockProfileResponse = {
    id: mockStudentId,
    student_id: '24CSA2BC172',
    name: 'Vedaang Sharma',
    email: 'vedaang@vgu.edu.in',
    phone: '9876543210',
    dob: '2004-05-10',
    address: 'Jaipur',
    university: 'Vivekananda Global University',
    course: 'BCA',
    department: 'Computer Science',
    specialization: 'AI & ML',
    semester: 5,
    cgpa: 8.75,
    tenth_percent: 91.5,
    twelfth_percent: 89.0,
    graduation_year: 2027,
    resume_url: `${mockStudentId}/resume-123.pdf`,
    profile_completion: 100,
    placement_status: 'not_placed',
    student_skills: [
      { id: 'link-1', skill_id: 'sk-1', skills: { id: 'sk-1', name: 'TypeScript', category: 'language' } },
      { id: 'link-2', skill_id: 'sk-2', skills: { id: 'sk-2', name: 'Angular', category: 'framework' } },
      { id: 'link-3', skill_id: 'sk-3', skills: { id: 'sk-3', name: 'Docker', category: 'tool' } }
    ],
    student_projects: [
      { id: 'proj-1', title: 'CampusConnect', description: 'Portal', technologies: ['Angular'], link: 'https://github.com' }
    ],
    certifications: [
      { id: 'cert-1', name: 'AWS', organization: 'Amazon', issue_date: '2026-01-15', credential_url: null }
    ],
    experiences: [
      { id: 'exp-1', organization: 'Acme', role: 'Intern', start_date: '2026-05-01', end_date: null, description: 'Built APIs' }
    ]
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ProfileService,
        {
          provide: AuthService,
          useValue: {
            currentUser: () => ({ id: mockStudentId, name: 'Vedaang Sharma', email: 'vedaang@vgu.edu.in', role: 'student' })
          }
        }
      ]
    });

    service = TestBed.inject(ProfileService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load and map student profile and sub-resources from API', async () => {
    const loadPromise = service.loadProfile();

    const req = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`);
    expect(req.request.method).toBe('GET');
    req.flush(mockProfileResponse);

    await loadPromise;

    const s = service.student();
    expect(s.name).toBe('Vedaang Sharma');
    expect(s.studentId).toBe('24CSA2BC172');
    expect(s.tenthPercent).toBe(91.5);
    expect(s.twelfthPercent).toBe(89.0);
    expect(s.semester).toBe(5);
    expect(s.programmingLanguages).toEqual(['TypeScript']);
    expect(s.frameworks).toEqual(['Angular']);
    expect(s.tools).toEqual(['Docker']);
    expect(s.projects.length).toBe(1);
    expect(s.certifications.length).toBe(1);
    expect(s.workExperience.length).toBe(1);
    expect(s.profileCompletion).toBe(100);
  });

  it('should update personal info via PATCH and reload profile', async () => {
    const updatePromise = service.updatePersonalInfo({ name: 'Updated Name', phone: '1112223334' });

    const patchReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`);
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({ name: 'Updated Name', phone: '1112223334', address: undefined });
    patchReq.flush({ ...mockProfileResponse, name: 'Updated Name' });

    await Promise.resolve();
    const reloadReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`);
    expect(reloadReq.request.method).toBe('GET');
    reloadReq.flush({ ...mockProfileResponse, name: 'Updated Name' });

    await updatePromise;
    expect(service.student().name).toBe('Updated Name');
  });

  it('should add and remove skills via backend API', async () => {
    const addPromise = service.addSkill('programmingLanguages', 'Python');

    const postReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}/skills`);
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({ name: 'Python', category: 'language' });
    postReq.flush({ id: 'link-4' });

    await Promise.resolve();
    const reloadReq1 = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`);
    reloadReq1.flush(mockProfileResponse);
    await addPromise;

    const removePromise = service.removeSkill('link-1');
    const delReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}/skills/link-1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ message: 'Skill removed' });

    await Promise.resolve();
    const reloadReq2 = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`);
    reloadReq2.flush(mockProfileResponse);
    await removePromise;
  });

  it('should add project, certification, and work experience via POST', async () => {
    const projPromise = service.addProject({ title: 'P1', description: 'Desc', technologies: ['TS'] });
    const projReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}/projects`);
    expect(projReq.request.method).toBe('POST');
    projReq.flush({ id: 'p-1' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`).flush(mockProfileResponse);
    await projPromise;

    const certPromise = service.addCertification({ name: 'C1', organization: 'Org', issueDate: '2026-01-01' });
    const certReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}/certifications`);
    expect(certReq.request.method).toBe('POST');
    certReq.flush({ id: 'c-1' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`).flush(mockProfileResponse);
    await certPromise;

    const expPromise = service.addWorkExperience({ organization: 'Org', role: 'Dev', startDate: '2026-01-01', description: 'Work' });
    const expReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}/experiences`);
    expect(expReq.request.method).toBe('POST');
    expReq.flush({ id: 'e-1' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`).flush(mockProfileResponse);
    await expPromise;
  });

  it('should upload resume via FormData and fetch fresh signed download URL', async () => {
    const file = new File(['%PDF-1.4'], 'resume.pdf', { type: 'application/pdf' });
    const uploadPromise = service.uploadResume(file);

    const postReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}/resume`);
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body instanceof FormData).toBeTrue();
    postReq.flush({ path: `${mockStudentId}/resume-999.pdf`, signedUrl: 'https://signed.test/url' });

    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`).flush(mockProfileResponse);
    const uploadResult = await uploadPromise;
    expect(uploadResult.path).toBe(`${mockStudentId}/resume-999.pdf`);

    const downloadPromise = service.getResumeDownloadUrl();
    const getReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}/resume`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush({ signedUrl: 'https://signed.test/fresh-url' });
    const url = await downloadPromise;
    expect(url).toBe('https://signed.test/fresh-url');
  });

  it('should delete resume, upload avatar, and delete avatar via API', async () => {
    const delResumePromise = service.deleteResume();
    const delResumeReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}/resume`);
    expect(delResumeReq.request.method).toBe('DELETE');
    delResumeReq.flush({ message: 'Resume deleted successfully', profile_completion: 90 });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`).flush({ ...mockProfileResponse, resume_url: null });
    await delResumePromise;

    const avatarFile = new File(['png'], 'avatar.png', { type: 'image/png' });
    const uploadAvatarPromise = service.uploadAvatar(avatarFile);
    const postAvatarReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}/avatar`);
    expect(postAvatarReq.request.method).toBe('POST');
    expect(postAvatarReq.request.body instanceof FormData).toBeTrue();
    postAvatarReq.flush({ path: `${mockStudentId}/avatar-1.png`, avatarUrl: 'https://public.test/avatar-1.png' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`).flush({ ...mockProfileResponse, avatar_url: 'https://public.test/avatar-1.png' });
    const avatarRes = await uploadAvatarPromise;
    expect(avatarRes.avatarUrl).toBe('https://public.test/avatar-1.png');

    const delAvatarPromise = service.deleteAvatar();
    const delAvatarReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}/avatar`);
    expect(delAvatarReq.request.method).toBe('DELETE');
    delAvatarReq.flush({ message: 'Avatar removed successfully' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`).flush({ ...mockProfileResponse, avatar_url: null });
    await delAvatarPromise;
  });

  it('should compute profile completion consistently with DB formula', () => {
    const base = service.calculateProfileCompletion({
      ...service.student(),
      skills: [],
      programmingLanguages: [],
      frameworks: [],
      tools: [],
      projects: [],
      certifications: [],
      resumeUrl: undefined
    });
    expect(base).toBe(50);

    const full = service.calculateProfileCompletion({
      ...service.student(),
      skills: ['A', 'B'],
      programmingLanguages: ['C'],
      projects: [{ id: '1', title: 'P', description: 'D', technologies: [] }],
      certifications: [{ id: '1', name: 'C', organization: 'O', issueDate: '2026-01-01' }],
      resumeUrl: 'stu/resume.pdf'
    });
    expect(full).toBe(100);
  });
});
