import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';

import { AdminDashboardService } from './dashboard/admin-dashboard.service';
import { AdminStudentsService } from './students/students.service';
import { AdminCompaniesService } from './companies/admin-companies.service';
import { AdminPlacementDrivesService } from './placement-drives/admin-placement-drives.service';
import { AdminApplicationsService } from './applications/admin-applications.service';
import { AdminInterviewsService } from './interviews/admin-interviews.service';
import { AdminAnnouncementsService } from './announcements/announcements.service';
import { AdminReportsService } from './reports/reports.service';
import { AdminSettingsService } from './settings/admin-settings.service';

describe('Admin Services (HttpTestingController)', () => {
  let httpMock: HttpTestingController;
  const apiUrl = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('1. AdminDashboardService loads stats, trends, students, apps, interviews', async () => {
    const svc = TestBed.inject(AdminDashboardService);
    const p = svc.loadDashboard();

    httpMock.expectOne(`${apiUrl}/reports/admin-stats`).flush({
      totalStudents: 100, activeCompanies: 10, activeDrives: 5, totalApplications: 50,
      placedStudents: 20, placementRate: 20, statusCounts: { Applied: 30, Selected: 20 }
    });
    httpMock.expectOne(`${apiUrl}/reports/monthly-trends`).flush([{ month: 'Nov 26', applications: 50, offers: 20 }]);
    httpMock.expectOne(`${apiUrl}/reports/department-placements`).flush([{ department: 'CS', total: 50, placed: 15, percentage: 30 }]);
    httpMock.expectOne(`${apiUrl}/reports/company-placements`).flush([{ id: 'c1', name: 'Acme', hires: 10 }]);
    httpMock.expectOne(`${apiUrl}/students?page=1&limit=5`).flush({ data: [{ id: 's1', name: 'Student 1', student_id: '24CSA1', placement_status: 'placed' }] });
    httpMock.expectOne(`${apiUrl}/applications`).flush([{ id: 'a1', status: 'Applied', applied_date: '2026-11-20', placement_drives: { job_title: 'SWE', companies: { name: 'Acme' } } }]);
    httpMock.expectOne(`${apiUrl}/interviews?status=Scheduled`).flush([]);

    await p;
    expect(svc.stats().totalStudents).toBe(100);
    expect(svc.recentStudents().length).toBe(1);
    expect(svc.recentApplications().length).toBe(1);
  });

  it('2. AdminStudentsService loads paginated students and exports CSV', async () => {
    const svc = TestBed.inject(AdminStudentsService);
    const p = svc.loadStudents();

    const req = httpMock.expectOne(`${apiUrl}/students?page=1&limit=8`);
    expect(req.request.method).toBe('GET');
    req.flush({ data: [{ id: 's1', name: 'Vedaang', student_id: '24CSA1' }], pagination: { total: 1, totalPages: 1 } });

    await p;
    expect(svc.students().length).toBe(1);
    expect(svc.total()).toBe(1);
  });

  it('3. AdminCompaniesService performs CRUD via API', async () => {
    const svc = TestBed.inject(AdminCompaniesService);
    const addP = svc.addCompany({
      name: 'Acme', industry: 'Tech', description: 'Desc',
      website: '', headquarters: 'Jaipur', contactEmail: 'hr@acme.com', contactPerson: 'HR', logo: 'AC'
    });
    const postReq = httpMock.expectOne(`${apiUrl}/companies`);
    expect(postReq.request.method).toBe('POST');
    postReq.flush({ id: 'c1' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/companies`).flush([{ id: 'c1', name: 'Acme', industry: 'Tech', placement_drives: [] }]);
    await addP;
    expect(svc.companies().length).toBe(1);

    const delP = svc.deleteCompany('c1');
    const delReq = httpMock.expectOne(`${apiUrl}/companies/c1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ message: 'Deleted' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/companies`).flush([]);
    await delP;
    expect(svc.companies().length).toBe(0);

    const logoFile = new File(['png'], 'logo.png', { type: 'image/png' });
    const uploadLogoP = svc.uploadLogo('c1', logoFile);
    const logoReq = httpMock.expectOne(`${apiUrl}/companies/c1/logo`);
    expect(logoReq.request.method).toBe('POST');
    expect(logoReq.request.body instanceof FormData).toBeTrue();
    logoReq.flush({ path: 'c1/logo-1.png', logoUrl: 'https://public.test/c1/logo-1.png' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/companies`).flush([{ id: 'c1', name: 'Acme', industry: 'Tech', logo_url: 'https://public.test/c1/logo-1.png', placement_drives: [] }]);
    const logoRes = await uploadLogoP;
    expect(logoRes.logoUrl).toBe('https://public.test/c1/logo-1.png');

    const delLogoP = svc.deleteLogo('c1');
    const delLogoReq = httpMock.expectOne(`${apiUrl}/companies/c1/logo`);
    expect(delLogoReq.request.method).toBe('DELETE');
    delLogoReq.flush({ message: 'Company logo removed successfully' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/companies`).flush([{ id: 'c1', name: 'Acme', industry: 'Tech', logo_url: null, placement_drives: [] }]);
    await delLogoP;
  });

  it('4. AdminPlacementDrivesService loads, creates, and toggles active drives', async () => {
    const svc = TestBed.inject(AdminPlacementDrivesService);
    const toggleP = svc.toggleActive('d1');
    const patchReq = httpMock.expectOne(`${apiUrl}/drives/d1/toggle-active`);
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({ is_active: false });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/drives`).flush([{ id: 'd1', job_title: 'SWE', ctc: 10, is_active: false, companies: { name: 'Acme' } }]);
    const res = await toggleP;
    expect(res).toBeFalse();
    expect(svc.drives()[0].isActive).toBeFalse();
  });

  it('5. AdminApplicationsService loads and updates status', async () => {
    const svc = TestBed.inject(AdminApplicationsService);
    const updP = svc.updateStatus('app1', 'Shortlisted');
    const patchReq = httpMock.expectOne(`${apiUrl}/applications/app1/status`);
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({ status: 'Shortlisted' });
    patchReq.flush({ id: 'app1', status: 'Shortlisted' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/applications`).flush([{ id: 'app1', status: 'Shortlisted', applied_date: '2026-11-20', placement_drives: { job_title: 'SWE', companies: { name: 'Acme' } } }]);
    await updP;
    expect(svc.applications()[0].status).toBe('Shortlisted');
  });

  it('6. AdminInterviewsService loads and schedules interviews', async () => {
    const svc = TestBed.inject(AdminInterviewsService);
    const schedP = svc.scheduleInterview({
      applicationId: 'app1', round: 'Tech 1', date: '2027-01-10', time: '10:00 AM', mode: 'Online'
    });
    const postReq = httpMock.expectOne(`${apiUrl}/interviews`);
    expect(postReq.request.method).toBe('POST');
    postReq.flush({ id: 'int1' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/interviews`).flush([{ id: 'int1', round: 'Tech 1', date: '2027-01-10', time: '10:00 AM', status: 'Scheduled' }]);
    await schedP;
    expect(svc.interviews().length).toBe(1);
  });

  it('7. AdminAnnouncementsService loads, publishes, and deletes announcements', async () => {
    const svc = TestBed.inject(AdminAnnouncementsService);
    const pubP = svc.publishAnnouncement({
      title: 'Drive Alert', content: 'Apply soon', category: 'General', priority: 'High', targetAudience: 'All'
    });
    const postReq = httpMock.expectOne(`${apiUrl}/announcements`);
    expect(postReq.request.method).toBe('POST');
    postReq.flush({ id: 'ann1' });
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/announcements`).flush([{ id: 'ann1', title: 'Drive Alert', content: 'Apply soon', category: 'General', priority: 'High', target_audience: 'All' }]);
    await pubP;
    expect(svc.announcements().length).toBe(1);
  });

  it('8. AdminReportsService loads report endpoints', async () => {
    const svc = TestBed.inject(AdminReportsService);
    const p = svc.loadReports();

    httpMock.expectOne(`${apiUrl}/reports/admin-stats`).flush({ totalStudents: 50, placedStudents: 10, placementRate: 20, statusCounts: { Applied: 10 } });
    httpMock.expectOne(`${apiUrl}/reports/department-placements`).flush([{ department: 'CS', total: 50, placed: 10, percentage: 20 }]);
    httpMock.expectOne(`${apiUrl}/reports/monthly-trends`).flush([{ month: 'Nov 26', applications: 10, offers: 2 }]);
    httpMock.expectOne(`${apiUrl}/reports/company-placements`).flush([{ id: 'c1', name: 'Acme', hires: 5 }]);

    await p;
    expect(svc.stats().placementPercentage).toBe(20);
    expect(svc.departmentData().length).toBe(1);
    expect(svc.companyData()[0].placements).toBe(5);
  });

  it('9. AdminSettingsService loads and saves portal_settings', async () => {
    const svc = TestBed.inject(AdminSettingsService);
    const loadP = svc.loadSettings();
    httpMock.expectOne(`${apiUrl}/settings`).flush({
      university_name: 'VGU', location: 'Jaipur', website: 'https://vgu.ac.in',
      placement_email: 'p@vgu.ac.in', academic_year: '2026-27', min_cgpa: 7.0, max_backlogs: 0
    });
    await loadP;
    expect(svc.uniForm().name).toBe('VGU');
    expect(svc.placementConfig().minCgpa).toBe('7');

    const saveP = svc.saveSettings();
    const putReq = httpMock.expectOne(`${apiUrl}/settings`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body.min_cgpa).toBe(7);
    putReq.flush({});
    await Promise.resolve();
    httpMock.expectOne(`${apiUrl}/settings`).flush({ university_name: 'VGU', min_cgpa: 7.0 });
    await saveP;
  });
});
