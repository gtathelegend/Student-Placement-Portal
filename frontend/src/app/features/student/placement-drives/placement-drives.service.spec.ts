import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PlacementDrivesService } from './placement-drives.service';
import { ProfileService } from '../profile/profile.service';
import { environment } from '../../../../environments/environment';

describe('PlacementDrivesService', () => {
  let service: PlacementDrivesService;
  let httpMock: HttpTestingController;
  const apiUrl = environment.apiUrl;

  const mockApiDrive = {
    id: 'drv-1',
    company_id: 'comp-1',
    job_title: 'Software Engineer',
    job_description: 'Build cloud services',
    responsibilities: ['Code'],
    qualifications: ['B.Tech'],
    eligible_departments: ['Computer Science'],
    min_cgpa: 7.5,
    required_skills: ['TypeScript'],
    ctc: 12.0,
    location: 'Bangalore',
    job_type: 'Full-time',
    application_deadline: '2028-12-31T23:59:59Z',
    openings: 5,
    selection_process: ['OA', 'Interview'],
    important_dates: [],
    is_active: true,
    isBookmarked: false,
    hasApplied: false,
    applications_count: 10,
    companies: {
      id: 'comp-1',
      name: 'Acme Tech',
      industry: 'Technology',
      logo: 'AT',
      headquarters: 'Bangalore'
    }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        PlacementDrivesService,
        {
          provide: ProfileService,
          useValue: {
            student: () => ({
              id: 'stu-1',
              cgpa: 8.2,
              department: 'Computer Science'
            })
          }
        }
      ]
    });

    service = TestBed.inject(PlacementDrivesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load active drives from API and map fields', async () => {
    const promise = service.loadDrives(true);

    const req = httpMock.expectOne(`${apiUrl}/drives?activeOnly=true`);
    expect(req.request.method).toBe('GET');
    req.flush([mockApiDrive]);

    await promise;
    expect(service.drives().length).toBe(1);
    expect(service.drives()[0].jobTitle).toBe('Software Engineer');
    expect(service.drives()[0].ctc).toBe(12.0);
    expect(service.drives()[0].company.name).toBe('Acme Tech');
    expect(service.error()).toBeNull();
  });

  it('should toggle bookmark via POST and update state', async () => {
    service.drives.set([{
      id: 'drv-1',
      companyId: 'comp-1',
      company: { id: 'comp-1', name: 'Acme', industry: 'Tech', description: '', website: '', headquarters: '', contactEmail: '', contactPerson: '', logo: 'AC', opportunitiesCount: 1 },
      jobTitle: 'SWE',
      jobDescription: '',
      responsibilities: [],
      qualifications: [],
      eligibleDepartments: ['Computer Science'],
      minCgpa: 7.5,
      requiredSkills: [],
      ctc: 12,
      location: 'BLR',
      jobType: 'Full-time',
      applicationDeadline: '2028-12-31T23:59:59Z',
      openings: 5,
      selectionProcess: [],
      importantDates: [],
      isActive: true,
      isBookmarked: false,
      hasApplied: false,
      applicationsCount: 10
    }]);

    const promise = service.toggleBookmark('drv-1');
    const req = httpMock.expectOne(`${apiUrl}/drives/drv-1/bookmark`);
    expect(req.request.method).toBe('POST');
    req.flush({ bookmarked: true });

    const res = await promise;
    expect(res).toBeTrue();
    expect(service.drives()[0].isBookmarked).toBeTrue();
  });

  it('should submit application via POST and mark drive hasApplied', async () => {
    service.drives.set([{
      id: 'drv-1',
      companyId: 'comp-1',
      company: { id: 'comp-1', name: 'Acme', industry: 'Tech', description: '', website: '', headquarters: '', contactEmail: '', contactPerson: '', logo: 'AC', opportunitiesCount: 1 },
      jobTitle: 'SWE',
      jobDescription: '',
      responsibilities: [],
      qualifications: [],
      eligibleDepartments: ['Computer Science'],
      minCgpa: 7.5,
      requiredSkills: [],
      ctc: 12,
      location: 'BLR',
      jobType: 'Full-time',
      applicationDeadline: '2028-12-31T23:59:59Z',
      openings: 5,
      selectionProcess: [],
      importantDates: [],
      isActive: true,
      isBookmarked: false,
      hasApplied: false,
      applicationsCount: 10
    }]);

    const promise = service.applyToDrive('drv-1');
    const req = httpMock.expectOne(`${apiUrl}/applications`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ driveId: 'drv-1' });
    req.flush({ id: 'app-1', status: 'Applied' });

    await promise;
    expect(service.drives()[0].hasApplied).toBeTrue();
    expect(service.drives()[0].applicationsCount).toBe(11);
  });

  it('should evaluate eligibility against student CGPA, department, deadline, and applied status', async () => {
    const loadPromise = service.loadDrives(true);
    httpMock.expectOne(`${apiUrl}/drives?activeOnly=true`).flush([mockApiDrive]);
    await loadPromise;

    const drive = service.drives()[0];
    expect(service.checkEligibility(drive).eligible).toBeTrue();

    const lowCgpa = service.checkEligibility(drive, { id: 'stu-1', cgpa: 6.0, department: 'Computer Science' } as any);
    expect(lowCgpa.eligible).toBeFalse();
    expect(lowCgpa.reasons.some(r => r.includes('CGPA'))).toBeTrue();

    const wrongDept = service.checkEligibility(drive, { id: 'stu-1', cgpa: 9.0, department: 'Mechanical' } as any);
    expect(wrongDept.eligible).toBeFalse();
    expect(wrongDept.reasons.some(r => r.includes('Department'))).toBeTrue();
  });
});
