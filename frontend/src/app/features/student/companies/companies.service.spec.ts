import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CompaniesService } from './companies.service';
import { environment } from '../../../../environments/environment';

describe('CompaniesService', () => {
  let service: CompaniesService;
  let httpMock: HttpTestingController;
  const apiUrl = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), CompaniesService]
    });

    service = TestBed.inject(CompaniesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load companies from API and support search/industry filtering', async () => {
    const promise = service.loadCompanies();

    const req = httpMock.expectOne(`${apiUrl}/companies`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: 'c-1',
        name: 'Acme Tech',
        industry: 'Technology',
        description: 'Cloud company',
        headquarters: 'Bangalore',
        logo: 'AT',
        placement_drives: [{ id: 'd-1', is_active: true }]
      },
      {
        id: 'c-2',
        name: 'FinServe',
        industry: 'Consulting',
        description: 'Advisory',
        headquarters: 'Mumbai',
        logo: 'FS',
        placement_drives: []
      }
    ]);

    await promise;
    expect(service.companies().length).toBe(2);
    expect(service.companies()[0].opportunitiesCount).toBe(1);
    expect(service.companies()[0].contactEmail).toBe('');

    service.industryFilter.set('Technology');
    expect(service.filteredCompanies().length).toBe(1);
    expect(service.filteredCompanies()[0].name).toBe('Acme Tech');
  });

  it('should fetch company detail and active drives by ID', async () => {
    const promise = service.fetchCompanyById('c-1');
    const req = httpMock.expectOne(`${apiUrl}/companies/c-1`);
    expect(req.request.method).toBe('GET');
    req.flush({
      id: 'c-1',
      name: 'Acme Tech',
      industry: 'Technology',
      description: 'Cloud company',
      headquarters: 'Bangalore',
      logo: 'AT',
      placement_drives: [
        { id: 'd-1', company_id: 'c-1', job_title: 'SWE', ctc: 12, location: 'BLR', is_active: true, application_deadline: '2028-01-01' }
      ]
    });

    const res = await promise;
    expect(res.company.name).toBe('Acme Tech');
    expect(res.drives.length).toBe(1);
    expect(res.drives[0].jobTitle).toBe('SWE');
  });
});
