import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { StudentSettingsService } from './settings.service';
import { AuthService } from '../../../core/auth/auth.service';
import { SupabaseService } from '../../../core/services/supabase.service';
import { environment } from '../../../../environments/environment';

describe('StudentSettingsService', () => {
  let service: StudentSettingsService;
  let httpMock: HttpTestingController;
  const apiUrl = environment.apiUrl;
  const mockStudentId = 'stu-123';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        StudentSettingsService,
        {
          provide: AuthService,
          useValue: { currentUser: () => ({ id: mockStudentId, name: 'Vedaang', email: 'v@vgu.edu.in', role: 'student' }) }
        },
        {
          provide: SupabaseService,
          useValue: { isConfigured: () => false }
        }
      ]
    });

    service = TestBed.inject(StudentSettingsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load account settings from GET /students/:id', async () => {
    const p = service.loadAccount();
    const req = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: mockStudentId, name: 'Vedaang Sharma', email: 'v@vgu.edu.in', phone: '9876543210' });

    await p;
    expect(service.accountForm()).toEqual({
      name: 'Vedaang Sharma',
      email: 'v@vgu.edu.in',
      phone: '9876543210'
    });
  });

  it('should save account settings via PATCH /students/:id and reload', async () => {
    const p = service.saveAccount('Updated Name', '1112223334');
    const patchReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`);
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({ name: 'Updated Name', phone: '1112223334' });
    patchReq.flush({ id: mockStudentId, name: 'Updated Name', phone: '1112223334' });

    await Promise.resolve();
    const reloadReq = httpMock.expectOne(`${apiUrl}/students/${mockStudentId}`);
    reloadReq.flush({ id: mockStudentId, name: 'Updated Name', email: 'v@vgu.edu.in', phone: '1112223334' });

    await p;
    expect(service.accountForm().name).toBe('Updated Name');
  });
});
