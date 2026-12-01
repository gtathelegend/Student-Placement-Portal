import { TestBed } from '@angular/core/testing';
import { SupabaseService } from './supabase.service';

describe('SupabaseService', () => {
  let service: SupabaseService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SupabaseService]
    });
    service = TestBed.inject(SupabaseService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should have initial reactive signals defined', () => {
    expect(service.session).toBeDefined();
    expect(service.user).toBeDefined();
    expect(service.isInitialized).toBeDefined();
    expect(service.isConfigured).toBeDefined();
    expect(service.isAuthenticated).toBeDefined();
  });

  it('should validate configuration without throwing', () => {
    const status = service.validateConfig();
    expect(status).toBeDefined();
    expect(typeof status.isConfigured).toBe('boolean');
    expect(Array.isArray(status.missingFields)).toBeTrue();
  });
});
