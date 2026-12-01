import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { importProvidersFrom } from '@angular/core';
import {
  LucideAngularModule,
  Menu, X, GraduationCap, ArrowRight, Briefcase, User, CheckCircle,
  Calendar, Shield, FileText, Building2, Check, ExternalLink, Award, Bell, TrendingUp
} from 'lucide-angular';
import { LandingComponent } from './landing.component';
import { routes } from '../../../app.routes';
import { AUTH_ROUTES } from '../../auth/auth.routes';

describe('LandingComponent & Public Routing', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LandingComponent],
      providers: [
        provideRouter(routes),
        importProvidersFrom(
          LucideAngularModule.pick({
            Menu, X, GraduationCap, ArrowRight, Briefcase, User, CheckCircle,
            Calendar, Shield, FileText, Building2, Check, ExternalLink, Award, Bell, TrendingUp
          })
        )
      ]
    }).compileComponents();
  });

  it('should render homepage sections with Login and Sign Up links', () => {
    const fixture = TestBed.createComponent(LandingComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.textContent).toContain('Connecting Campus Talent with Career Opportunities');
    expect(el.textContent).toContain('About CampusConnect');
    expect(el.textContent).toContain('Platform Features');
    expect(el.textContent).toContain('How It Works');
    expect(el.textContent).toContain('Placement Administrators');
    expect(el.querySelector('a[href="/auth/login"]')).toBeTruthy();
    expect(el.querySelector('a[href="/auth/register"]')).toBeTruthy();
    expect(el.querySelector('a[href="https://github.com/gtathelegend/Student-Placement-Portal"]')).toBeTruthy();
  });

  it('should configure / for LandingComponent and preserve /auth/reset-password route', () => {
    const rootRoute = routes.find(r => r.path === '');
    expect(rootRoute).toBeTruthy();
    expect(rootRoute?.loadComponent).toBeDefined();

    const resetRoute = AUTH_ROUTES.find(r => r.path === 'reset-password');
    expect(resetRoute).toBeTruthy();
    const verifyRoute = AUTH_ROUTES.find(r => r.path === 'verify-email');
    expect(verifyRoute).toBeTruthy();
  });
});
