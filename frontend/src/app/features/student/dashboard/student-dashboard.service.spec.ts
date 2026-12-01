import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { StudentDashboardService } from './student-dashboard.service';
import { ProfileService } from '../profile/profile.service';
import { PlacementDrivesService } from '../placement-drives/placement-drives.service';
import { ApplicationsService } from '../applications/applications.service';
import { environment } from '../../../../environments/environment';

describe('StudentDashboardService', () => {
  let service: StudentDashboardService;
  let httpMock: HttpTestingController;
  const apiUrl = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        StudentDashboardService,
        {
          provide: ProfileService,
          useValue: {
            student: () => ({
              id: 'stu-1',
              name: 'Vedaang',
              cgpa: 8.5,
              department: 'Computer Science',
              skills: ['TS', 'JS', 'SQL'],
              programmingLanguages: [],
              frameworks: [],
              tools: [],
              projects: [{ id: '1', title: 'P1', description: 'D1', technologies: [] }],
              certifications: [],
              resumeUrl: 'stu-1/cv.pdf'
            }),
            loadProfile: jasmine.createSpy('loadProfile').and.resolveTo()
          }
        },
        {
          provide: PlacementDrivesService,
          useValue: {
            drives: () => [{ id: 'drv-1', isActive: true }],
            loadDrives: jasmine.createSpy('loadDrives').and.resolveTo(),
            checkEligibility: () => ({ eligible: true, reasons: [] }),
            applyToDrive: jasmine.createSpy('applyToDrive').and.resolveTo({})
          }
        },
        {
          provide: ApplicationsService,
          useValue: {
            applications: () => [{ id: 'app-1', status: 'Shortlisted' }],
            loadMyApplications: jasmine.createSpy('loadMyApplications').and.resolveTo()
          }
        }
      ]
    });

    service = TestBed.inject(StudentDashboardService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load dashboard interviews, announcements, and unread notifications from API', async () => {
    const promise = service.loadDashboard();

    const intReq = httpMock.expectOne(`${apiUrl}/interviews/my`);
    const annReq = httpMock.expectOne(`${apiUrl}/announcements`);
    const notifReq = httpMock.expectOne(`${apiUrl}/notifications?unreadOnly=true`);

    intReq.flush([
      {
        id: 'int-1',
        application_id: 'app-1',
        student_id: 'stu-1',
        round: 'Technical Round 1',
        date: '2027-01-10',
        time: '10:00 AM',
        mode: 'Online',
        status: 'Scheduled',
        applications: { placement_drives: { job_title: 'SWE', companies: { name: 'Acme' } } }
      }
    ]);
    annReq.flush([{ id: 'ann-1', title: 'Notice', content: 'Info', priority: 'High', category: 'General', published_at: '2026-12-01' }]);
    notifReq.flush([{ id: 'n-1' }, { id: 'n-2' }]);

    await promise;

    expect(service.interviews().length).toBe(1);
    expect(service.announcements().length).toBe(1);
    expect(service.unreadNotificationsCount()).toBe(2);
    expect(service.stats()).toEqual({
      availableOpportunities: 1,
      applicationsSubmitted: 1,
      shortlisted: 1,
      upcomingInterviews: 1
    });
    expect(service.missingProfileItems()).toEqual(['At least 1 certification']);
  });

  it('should set errorMessage when dashboard API calls fail', async () => {
    const promise = service.loadDashboard();

    httpMock.expectOne(`${apiUrl}/interviews/my`).flush({ error: 'Server error' }, { status: 500, statusText: 'Server Error' });
    httpMock.expectOne(`${apiUrl}/announcements`).flush([]);
    httpMock.expectOne(`${apiUrl}/notifications?unreadOnly=true`).flush([]);

    await expectAsync(promise).toBeRejected();
    expect(service.errorMessage()).toBe('Server error');
    expect(service.isLoading()).toBeFalse();
  });
});
