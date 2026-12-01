import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { roleGuard } from './role.guard';
import { AuthService } from '../auth/auth.service';
import { UserRole } from '../models';

describe('roleGuard', () => {
  let mockAuthService: {
    isAuthenticated: jasmine.Spy;
    userRole: jasmine.Spy;
  };
  let router: Router;

  beforeEach(() => {
    mockAuthService = {
      isAuthenticated: jasmine.createSpy('isAuthenticated').and.returnValue(true),
      userRole: jasmine.createSpy('userRole').and.returnValue('student' as UserRole)
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService }
      ]
    });

    router = TestBed.inject(Router);
  });

  function createRouteSnapshot(data: Record<string, any>): ActivatedRouteSnapshot {
    return { data } as unknown as ActivatedRouteSnapshot;
  }

  function createStateSnapshot(url: string): RouterStateSnapshot {
    return { url } as unknown as RouterStateSnapshot;
  }

  it('redirects unauthenticated user to /auth/login', () => {
    mockAuthService.isAuthenticated.and.returnValue(false);
    const route = createRouteSnapshot({ roles: ['admin'] });
    const state = createStateSnapshot('/admin/dashboard');

    const result = TestBed.runInInjectionContext(() => roleGuard(route, state));
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/auth/login');
  });

  it('student accessing admin route is redirected to student dashboard', () => {
    mockAuthService.isAuthenticated.and.returnValue(true);
    mockAuthService.userRole.and.returnValue('student');
    const route = createRouteSnapshot({ roles: ['admin', 'placement_officer'] });
    const state = createStateSnapshot('/admin/dashboard');

    const result = TestBed.runInInjectionContext(() => roleGuard(route, state));
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/student/dashboard');
  });

  it('placement officer can access admin layout', () => {
    mockAuthService.isAuthenticated.and.returnValue(true);
    mockAuthService.userRole.and.returnValue('placement_officer');
    const route = createRouteSnapshot({ roles: ['admin', 'placement_officer'] });
    const state = createStateSnapshot('/admin/dashboard');

    const result = TestBed.runInInjectionContext(() => roleGuard(route, state));
    expect(result).toBeTrue();
  });

  it('admin can access admin layout', () => {
    mockAuthService.isAuthenticated.and.returnValue(true);
    mockAuthService.userRole.and.returnValue('admin');
    const route = createRouteSnapshot({ roles: ['admin', 'placement_officer'] });
    const state = createStateSnapshot('/admin/dashboard');

    const result = TestBed.runInInjectionContext(() => roleGuard(route, state));
    expect(result).toBeTrue();
  });

  it('placement officer cannot access admin settings', () => {
    mockAuthService.isAuthenticated.and.returnValue(true);
    mockAuthService.userRole.and.returnValue('placement_officer');
    const route = createRouteSnapshot({ roles: ['admin'] });
    const state = createStateSnapshot('/admin/settings');

    const result = TestBed.runInInjectionContext(() => roleGuard(route, state));
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/admin/dashboard');
  });

  it('student cannot access admin settings', () => {
    mockAuthService.isAuthenticated.and.returnValue(true);
    mockAuthService.userRole.and.returnValue('student');
    const route = createRouteSnapshot({ roles: ['admin'] });
    const state = createStateSnapshot('/admin/settings');

    const result = TestBed.runInInjectionContext(() => roleGuard(route, state));
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/student/dashboard');
  });

  it('existing single-role route definitions still work', () => {
    mockAuthService.isAuthenticated.and.returnValue(true);
    mockAuthService.userRole.and.returnValue('student');
    const route = createRouteSnapshot({ role: 'student' });
    const state = createStateSnapshot('/student/profile');

    const result = TestBed.runInInjectionContext(() => roleGuard(route, state));
    expect(result).toBeTrue();

    // Rejection with single role
    mockAuthService.userRole.and.returnValue('student');
    const adminRoute = createRouteSnapshot({ role: 'admin' });
    const rejectResult = TestBed.runInInjectionContext(() => roleGuard(adminRoute, state));
    expect(rejectResult instanceof UrlTree).toBeTrue();
    expect((rejectResult as UrlTree).toString()).toBe('/student/dashboard');
  });

  it('unauthorized users do not enter redirect loops', () => {
    mockAuthService.isAuthenticated.and.returnValue(true);
    mockAuthService.userRole.and.returnValue('student');

    // Student attempting to navigate to fallback URL itself when denied
    const route = createRouteSnapshot({ roles: ['admin'] });
    const loopState = createStateSnapshot('/student/dashboard');

    const result = TestBed.runInInjectionContext(() => roleGuard(route, loopState));
    expect(result instanceof UrlTree).toBeTrue();
    // Breaks loop to /auth/login
    expect((result as UrlTree).toString()).toBe('/auth/login');
  });
});
