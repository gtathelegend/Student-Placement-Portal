import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NotificationsService } from './notifications.service';
import { environment } from '../../../../environments/environment';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let httpMock: HttpTestingController;
  const apiUrl = environment.apiUrl;

  const mockNotifs = [
    { id: 'n-1', title: 'Shortlisted', message: 'Congrats', category: 'Application', is_read: false, created_at: '2026-12-01T10:00:00Z' },
    { id: 'n-2', title: 'Notice', message: 'Talk at 2 PM', category: 'Announcement', is_read: true, created_at: '2026-11-30T10:00:00Z' }
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), NotificationsService]
    });

    service = TestBed.inject(NotificationsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load notifications and compute unread count and unread-only filter', async () => {
    const promise = service.loadNotifications();
    const req = httpMock.expectOne(`${apiUrl}/notifications`);
    expect(req.request.method).toBe('GET');
    req.flush(mockNotifs);

    await promise;
    expect(service.notifications().length).toBe(2);
    expect(service.unreadCount()).toBe(1);

    service.setUnreadOnly(true);
    expect(service.filteredNotifications().length).toBe(1);
    expect(service.filteredNotifications()[0].id).toBe('n-1');
  });

  it('should mark single notification as read and refresh list', async () => {
    service.notifications.set([
      { id: 'n-1', title: 'Shortlisted', message: 'Congrats', category: 'Application', isRead: false, createdAt: '2026-12-01T10:00:00Z' }
    ]);

    const promise = service.markRead('n-1');
    const patchReq = httpMock.expectOne(`${apiUrl}/notifications/n-1/read`);
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({ id: 'n-1', is_read: true });

    await Promise.resolve();
    const reloadReq = httpMock.expectOne(`${apiUrl}/notifications`);
    reloadReq.flush([{ ...mockNotifs[0], is_read: true }]);

    await promise;
    expect(service.unreadCount()).toBe(0);
  });

  it('should mark all notifications as read and refresh list', async () => {
    const promise = service.markAllRead();
    const patchReq = httpMock.expectOne(`${apiUrl}/notifications/read-all`);
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({ message: 'All marked as read' });

    await Promise.resolve();
    const reloadReq = httpMock.expectOne(`${apiUrl}/notifications`);
    reloadReq.flush(mockNotifs.map(n => ({ ...n, is_read: true })));

    await promise;
    expect(service.unreadCount()).toBe(0);
  });
});
