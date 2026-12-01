import { Injectable, signal, computed, NgZone, inject } from '@angular/core';
import { createClient, SupabaseClient, Session, User, AuthChangeEvent } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  missingFields: string[];
}

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private ngZone = inject(NgZone);

  private clientInstance: SupabaseClient | null = null;

  // Reactive state signals
  private readonly sessionSignal = signal<Session | null>(null);
  private readonly userSignal = signal<User | null>(null);
  private readonly isInitializedSignal = signal<boolean>(false);
  private readonly isConfiguredSignal = signal<boolean>(false);
  private readonly lastAuthEventSignal = signal<AuthChangeEvent | null>(null);
  private readonly isRecoveryModeSignal = signal<boolean>(false);

  // Readonly public signal accessors
  readonly session = this.sessionSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly isInitialized = this.isInitializedSignal.asReadonly();
  readonly isConfigured = this.isConfiguredSignal.asReadonly();
  readonly lastAuthEvent = this.lastAuthEventSignal.asReadonly();
  readonly isRecoveryMode = this.isRecoveryModeSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.sessionSignal());

  constructor() {
    this.initializeClient();
  }

  /**
   * Evaluates environment configuration and creates the Supabase client.
   * Enforces that only public/anon keys are accepted.
   */
  private initializeClient(): void {
    const configStatus = this.validateConfig();
    this.isConfiguredSignal.set(configStatus.isConfigured);

    if (!configStatus.isConfigured) {
      console.warn(
        `[SupabaseService] Configuration incomplete. Missing: ${configStatus.missingFields.join(', ')}. ` +
        `Please set SUPABASE_URL and SUPABASE_ANON_KEY in your .env or environment.development.ts.`
      );
      this.isInitializedSignal.set(true);
      return;
    }

    try {
      this.clientInstance = createClient(
        environment.supabase.url,
        environment.supabase.anonKey,
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storageKey: 'campusconnect_sb_auth'
          }
        }
      );

      // Initialize session and attach auth change listener
      this.clientInstance.auth.getSession().then(({ data, error }) => {
        this.ngZone.run(() => {
          if (!error && data.session) {
            this.sessionSignal.set(data.session);
            this.userSignal.set(data.session.user);
          }
          this.isInitializedSignal.set(true);
        });
      });

      this.clientInstance.auth.onAuthStateChange((event: AuthChangeEvent, session: Session | null) => {
        this.ngZone.run(() => {
          this.lastAuthEventSignal.set(event);
          if (event === 'PASSWORD_RECOVERY') {
            this.isRecoveryModeSignal.set(true);
          } else if (event === 'SIGNED_OUT') {
            this.isRecoveryModeSignal.set(false);
          }
          this.sessionSignal.set(session);
          this.userSignal.set(session ? session.user : null);
        });
      });

    } catch (err) {
      console.error('[SupabaseService] Error initializing Supabase client:', (err as Error).message);
      this.isInitializedSignal.set(true);
    }
  }

  /**
   * Clears the password recovery mode flag once password update completes or user signs out.
   */
  clearRecoveryMode(): void {
    this.isRecoveryModeSignal.set(false);
  }

  /**
   * Validates presence of required public credentials without logging sensitive contents.
   */
  validateConfig(): SupabaseConfigStatus {
    const url = environment.supabase?.url?.trim() || '';
    const anonKey = environment.supabase?.anonKey?.trim() || '';

    const hasUrl = !!url && !url.includes('placeholder') && !url.includes('YOUR_SUPABASE_URL');
    const hasAnonKey = !!anonKey && !anonKey.includes('placeholder') && !anonKey.includes('YOUR_SUPABASE_ANON_KEY');

    const missingFields: string[] = [];
    if (!hasUrl) missingFields.push('Supabase Project URL');
    if (!hasAnonKey) missingFields.push('Supabase Anon/Publishable Key');

    return {
      isConfigured: hasUrl && hasAnonKey,
      hasUrl,
      hasAnonKey,
      missingFields
    };
  }

  /**
   * Returns the initialized Supabase client instance.
   * Throws an error if invoked when configuration is missing.
   */
  get client(): SupabaseClient {
    if (!this.clientInstance) {
      throw new Error(
        '[SupabaseService] Cannot access Supabase client because credentials are not configured. ' +
        'Please enter your SUPABASE_URL and SUPABASE_ANON_KEY.'
      );
    }
    return this.clientInstance;
  }

  /**
   * Access to Supabase Auth API
   */
  get auth() {
    return this.client.auth;
  }

  /**
   * Access to Supabase Database query builder
   */
  from(relation: string) {
    return this.client.from(relation as any);
  }

  /**
   * Access to Supabase Storage API
   */
  get storage() {
    return this.client.storage;
  }

  /**
   * Access to Supabase Realtime Channels
   */
  channel(name: string) {
    return this.client.channel(name);
  }
}
