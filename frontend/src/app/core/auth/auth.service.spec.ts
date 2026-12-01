import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { AuthService } from './auth.service';
import { SupabaseService } from '../services/supabase.service';
import { ToastService } from '../services/toast.service';
import { ResetPasswordComponent } from '../../features/auth/pages/reset-password/reset-password.component';
import { VerifyEmailComponent } from '../../features/auth/pages/verify-email/verify-email.component';
import { environment } from '../../../environments/environment';
import { environment as prodTemplateEnv } from '../../../environments/environment.prod.example';

describe('AuthService, ResetPasswordComponent, and VerifyEmailComponent', () => {
  let mockAuthApi: {
    signUp: jasmine.Spy;
    resetPasswordForEmail: jasmine.Spy;
    updateUser: jasmine.Spy;
    getSession: jasmine.Spy;
    signOut: jasmine.Spy;
  };
  let mockSupabaseService: any;
  let mockToast: jasmine.SpyObj<ToastService>;
  let recoveryModeWritable = signal(false);
  let sessionWritable = signal<any>(null);

  beforeEach(() => {
    recoveryModeWritable = signal(false);
    sessionWritable = signal<any>(null);

    mockAuthApi = {
      signUp: jasmine.createSpy('signUp').and.resolveTo({ data: { user: { id: 'u1', identities: [{}] }, session: null }, error: null }),
      resetPasswordForEmail: jasmine.createSpy('resetPasswordForEmail').and.resolveTo({ error: null }),
      updateUser: jasmine.createSpy('updateUser').and.resolveTo({ data: { user: { id: 'u1' } }, error: null }),
      getSession: jasmine.createSpy('getSession').and.resolveTo({ data: { session: null }, error: null }),
      signOut: jasmine.createSpy('signOut').and.resolveTo({ error: null })
    };

    mockSupabaseService = {
      isConfigured: signal(true).asReadonly(),
      isInitialized: signal(true).asReadonly(),
      isRecoveryMode: recoveryModeWritable.asReadonly(),
      session: sessionWritable.asReadonly(),
      auth: mockAuthApi,
      from: jasmine.createSpy('from').and.returnValue({
        select: () => ({ eq: () => ({ single: async () => ({ data: { role: 'student', name: 'Test Student' } }) }) })
      }),
      clearRecoveryMode: jasmine.createSpy('clearRecoveryMode')
    };

    mockToast = jasmine.createSpyObj<ToastService>('ToastService', ['success', 'error', 'info']);

    TestBed.configureTestingModule({
      imports: [ResetPasswordComponent, VerifyEmailComponent],
      providers: [
        provideRouter([]),
        { provide: SupabaseService, useValue: mockSupabaseService },
        { provide: ToastService, useValue: mockToast }
      ]
    });
  });

  it('1. should verify local and production environment frontendUrl values', () => {
    expect(environment.frontendUrl).toBe('http://localhost:4200');
    expect(prodTemplateEnv.frontendUrl).toBe('https://campusconnect.vedaangsharma.in');
    expect(prodTemplateEnv.apiUrl).toBe('https://api.campusconnect.vedaangsharma.in/api/v1');
  });

  it('2. resetPasswordForEmail should redirect to /auth/reset-password without localhost:3000', async () => {
    const authService = TestBed.inject(AuthService);
    const ok = await authService.resetPassword('student@vgu.edu.in');

    expect(ok).toBeTrue();
    expect(mockAuthApi.resetPasswordForEmail).toHaveBeenCalledWith('student@vgu.edu.in', {
      redirectTo: `${environment.frontendUrl}/auth/reset-password`
    });
    const usedRedirect = mockAuthApi.resetPasswordForEmail.calls.mostRecent().args[1].redirectTo;
    expect(usedRedirect).not.toContain('localhost:3000');
  });

  it('3. register should set emailRedirectTo /auth/verify-email and lock role to student', async () => {
    const authService = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    const ok = await authService.register({
      email: 'student@vgu.edu.in',
      password: 'Password123!',
      name: 'Student One'
    });

    expect(ok).toBeTrue();
    expect(mockAuthApi.signUp).toHaveBeenCalled();
    const signUpArgs = mockAuthApi.signUp.calls.mostRecent().args[0];
    expect(signUpArgs.options.emailRedirectTo).toBe(`${environment.frontendUrl}/auth/verify-email`);
    expect(signUpArgs.options.data.role).toBe('student');
  });

  it('4. updateRecoveredPassword should call updateUser, clear recovery mode, and navigate to login', async () => {
    const authService = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    const navSpy = spyOn(router, 'navigate');

    const res = await authService.updateRecoveredPassword('NewPassword123!');
    expect(res.ok).toBeTrue();
    expect(mockAuthApi.updateUser).toHaveBeenCalledWith({ password: 'NewPassword123!' });
    expect(mockSupabaseService.clearRecoveryMode).toHaveBeenCalled();
    expect(navSpy).toHaveBeenCalledWith(['/auth/login']);
  });

  it('5. ResetPasswordComponent should handle refresh during recovery, expired token, and failed password update', async () => {
    const router = TestBed.inject(Router);
    const navSpy = spyOn(router, 'navigate');

    // Expired / missing session
    const fixtureExpired = TestBed.createComponent(ResetPasswordComponent);
    await fixtureExpired.componentInstance.ngOnInit();
    expect(fixtureExpired.componentInstance.linkError()).toBeTruthy();

    // Simulated page refresh during recovery: isRecoveryMode is false, but getSession() restores recovery session
    mockAuthApi.getSession.and.resolveTo({
      data: { session: { access_token: 'rec-tok', user: { id: 'u1', email: 's@vgu.edu.in' } } },
      error: null
    });
    const fixtureValid = TestBed.createComponent(ResetPasswordComponent);
    await fixtureValid.componentInstance.ngOnInit();
    expect(fixtureValid.componentInstance.linkError()).toBeNull();
    expect(fixtureValid.componentInstance.checkingSession()).toBeFalse();
    expect(navSpy).not.toHaveBeenCalled();

    // Failed password update should display error and NOT redirect
    mockAuthApi.updateUser.and.resolveTo({ data: { user: null }, error: { message: 'Weak password' } });
    fixtureValid.componentInstance.form.setValue({
      password: 'NewStrongPassword1!',
      confirmPassword: 'NewStrongPassword1!'
    });
    await fixtureValid.componentInstance.onSubmit();
    expect(fixtureValid.componentInstance.submitError()).toBe('Weak password');
    expect(navSpy).not.toHaveBeenCalled();

    // Successful password update should call updateUser and redirect to /auth/login
    mockAuthApi.updateUser.and.resolveTo({ data: { user: { id: 'u1' } }, error: null });
    await fixtureValid.componentInstance.onSubmit();
    expect(mockAuthApi.updateUser).toHaveBeenCalledWith({ password: 'NewStrongPassword1!' });
    expect(navSpy).toHaveBeenCalledWith(['/auth/login']);
  });

  it('6. VerifyEmailComponent should reject direct/invalid visits and accept confirmed sessions', async () => {
    // Direct visit / expired / already-used token with no active session must fail, never auto-verify
    mockAuthApi.getSession.and.resolveTo({ data: { session: null }, error: null });
    const fixtureNoSession = TestBed.createComponent(VerifyEmailComponent);
    await fixtureNoSession.componentInstance.ngOnInit();
    expect(fixtureNoSession.componentInstance.status()).toBe('error');

    // Confirmed session succeeds
    mockAuthApi.getSession.and.resolveTo({
      data: {
        session: {
          access_token: 'ver-tok',
          user: { id: 'u1', email: 's@vgu.edu.in', email_confirmed_at: '2026-12-02T00:00:00Z', user_metadata: {} }
        }
      },
      error: null
    });
    const fixtureSuccess = TestBed.createComponent(VerifyEmailComponent);
    await fixtureSuccess.componentInstance.ngOnInit();
    expect(fixtureSuccess.componentInstance.status()).toBe('verified');

    // Supabase token error
    mockAuthApi.getSession.and.resolveTo({
      data: { session: null },
      error: { message: 'Token has expired or is invalid' }
    });
    const fixtureErr = TestBed.createComponent(VerifyEmailComponent);
    await fixtureErr.componentInstance.ngOnInit();
    expect(fixtureErr.componentInstance.status()).toBe('error');
    expect(fixtureErr.componentInstance.message()).toContain('expired');
  });

  it('7. AuthService global PASSWORD_RECOVERY handler should redirect from / and /auth/login, skip when on /auth/reset-password, and ignore ordinary SIGNED_IN', () => {
    const router = TestBed.inject(Router);
    let currentUrl = '/';
    spyOnProperty(router, 'url', 'get').and.callFake(() => currentUrl);
    const navSpy = spyOn(router, 'navigate');

    TestBed.inject(AuthService);

    // 1. Ordinary SIGNED_IN (isRecoveryMode = false) must NOT redirect
    sessionWritable.set({ access_token: 'normal-tok', user: { id: 'u1' } });
    TestBed.flushEffects();
    expect(navSpy).not.toHaveBeenCalled();

    // 2. Expired/invalid recovery (isRecoveryMode = true, session = null) must NOT redirect
    sessionWritable.set(null);
    recoveryModeWritable.set(true);
    TestBed.flushEffects();
    expect(navSpy).not.toHaveBeenCalled();

    // 3. Recovery event falling back to '/' -> redirects to /auth/reset-password
    currentUrl = '/';
    sessionWritable.set({ access_token: 'rec-tok', user: { id: 'u1' } });
    TestBed.flushEffects();
    expect(navSpy).toHaveBeenCalledWith(['/auth/reset-password'], { replaceUrl: true });
    navSpy.calls.reset();

    // 4. Recovery event while on '/auth/login' -> redirects to /auth/reset-password
    currentUrl = '/auth/login';
    recoveryModeWritable.set(false);
    TestBed.flushEffects();
    recoveryModeWritable.set(true);
    TestBed.flushEffects();
    expect(navSpy).toHaveBeenCalledWith(['/auth/reset-password'], { replaceUrl: true });
    navSpy.calls.reset();

    // 5. Already on '/auth/reset-password' -> must NOT trigger duplicate navigation
    currentUrl = '/auth/reset-password';
    recoveryModeWritable.set(false);
    TestBed.flushEffects();
    recoveryModeWritable.set(true);
    TestBed.flushEffects();
    expect(navSpy).not.toHaveBeenCalled();
  });
});
