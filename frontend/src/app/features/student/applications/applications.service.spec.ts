import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationsService } from './applications.service';
import { environment } from '../../../../environments/environment';

describe('ApplicationsService', () => {
  let service: ApplicationsService;
  let httpMock: HttpTestingController;
  const apiUrl = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ApplicationsService
      ]
    });

    service = TestBed.inject(ApplicationsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load student applications and map timeline from status history', async () => {
    const promise = service.loadMyApplications();

    const req = httpMock.expectOne(`${apiUrl}/applications/my`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: 'app-1',
        student_id: 'stu-1',
        drive_id: 'drv-1',
        status: 'Shortlisted',
        applied_date: '2026-11-20',
        last_updated: '2026-11-22T10:00:00Z',
        placement_drives: {
          id: 'drv-1',
          job_title: 'Backend Engineer',
          companies: { id: 'c-1', name: 'Acme Corp' }
        },
        application_status_history: [
          { stage: 'Application Submitted', created_at: '2026-11-20T09:00:00Z' },
          { stage: 'Technical Assessment', created_at: '2026-11-22T10:00:00Z' }
        ]
      }
    ]);

    await promise;

    expect(service.applications().length).toBe(1);
    expect(service.applications()[0].companyName).toBe('Acme Corp');
    expect(service.applications()[0].jobTitle).toBe('Backend Engineer');
    expect(service.applications()[0].timeline.length).toBe(2);
    expect(service.counts().total).toBe(1);
    expect(service.counts().shortlisted).toBe(1);
  });

  it('should set error signal when loading applications fails', async () => {
    const promise = service.loadMyApplications();
    const req = httpMock.expectOne(`${apiUrl}/applications/my`);
    req.flush({ error: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    await expectAsync(promise).toBeRejected();
    expect(service.error()).toBe('Unauthorized');
    expect(service.loading()).toBeFalse();
  });
});
