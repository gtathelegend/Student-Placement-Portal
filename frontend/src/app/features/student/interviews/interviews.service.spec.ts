import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { InterviewsService } from './interviews.service';
import { environment } from '../../../../environments/environment';

describe('InterviewsService', () => {
  let service: InterviewsService;
  let httpMock: HttpTestingController;
  const apiUrl = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), InterviewsService]
    });

    service = TestBed.inject(InterviewsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load student interviews and separate upcoming vs completed', async () => {
    const promise = service.loadMyInterviews();

    const req = httpMock.expectOne(`${apiUrl}/interviews/my`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: 'int-1',
        application_id: 'app-1',
        student_id: 'stu-1',
        round: 'Technical Round 1',
        date: '2027-01-15',
        time: '10:00 AM',
        mode: 'Online',
        meeting_link: 'https://meet.example.com/1',
        status: 'Scheduled',
        applications: { placement_drives: { job_title: 'SWE', companies: { name: 'Acme' } } }
      },
      {
        id: 'int-2',
        application_id: 'app-2',
        student_id: 'stu-1',
        round: 'HR Round',
        date: '2026-11-10',
        time: '2:00 PM',
        mode: 'In-person',
        venue: 'Block A',
        status: 'Completed',
        feedback: 'Good communication',
        applications: { placement_drives: { job_title: 'Analyst', companies: { name: 'Beta' } } }
      }
    ]);

    await promise;
    expect(service.myInterviews().length).toBe(2);
    expect(service.upcoming().length).toBe(1);
    expect(service.completed().length).toBe(1);
    expect(service.completed()[0].venue).toBe('Block A');
    expect(service.completed()[0].feedback).toBe('Good communication');
  });

  it('should fetch individual interview details', async () => {
    const promise = service.fetchInterviewById('int-1');
    const req = httpMock.expectOne(`${apiUrl}/interviews/int-1`);
    expect(req.request.method).toBe('GET');
    req.flush({
      id: 'int-1',
      application_id: 'app-1',
      student_id: 'stu-1',
      round: 'Final Round',
      date: '2027-02-01',
      time: '11:00 AM',
      mode: 'Online',
      status: 'Scheduled'
    });

    const detail = await promise;
    expect(detail.round).toBe('Final Round');
    expect(service.selected()?.id).toBe('int-1');
  });
});
