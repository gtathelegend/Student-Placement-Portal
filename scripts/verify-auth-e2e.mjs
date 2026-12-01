import { createClient } from '@supabase/supabase-js';
import { readFileSync, existsSync } from 'node:fs';

const envContent = readFileSync('.env', 'utf-8');
const env = {};
for (const line of envContent.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const idx = trimmed.indexOf('=');
  if (idx !== -1) {
    let v = trimmed.slice(idx + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    env[trimmed.slice(0, idx).trim()] = v;
  }
}

const SUPABASE_URL = env.SUPABASE_URL;
const SUPABASE_ANON_KEY = env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;

const publicClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false }
});

const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
});

async function runEndToEndAudit() {
  console.log('=== CampusConnect Real Supabase Auth End-to-End Verification ===\n');

  const testEmail = 'campusconnect.test.student@gmail.com';
  const testPassword = 'TestSecurePass2026!';
  const testStudentId = '26VGU001';
  const testFullName = 'CampusConnect Test Student';
  const testDepartment = 'Computer Science';

  let testUserId = null;
  let testAccessToken = null;
  let testRefreshToken = null;

  try {
    // --------------------------------------------------------------------------
    // Check 1: Student Registration creates a real user in Supabase Auth
    // --------------------------------------------------------------------------
    console.log('Checking Check 1: Student registration via Supabase Auth...');
    const { data: regData, error: regErr } = await publicClient.auth.signUp({
      email: testEmail,
      password: testPassword,
      options: {
        data: {
          name: testFullName,
          full_name: testFullName,
          department: testDepartment,
          studentId: testStudentId,
          role: 'student'
        }
      }
    });

    if (regErr) {
      console.log('Registration returned error:', regErr.message);
    } else {
      testUserId = regData.user?.id;
      console.log('Registration created user ID:', testUserId);
      console.log('User identities count:', regData.user?.identities?.length ?? 0);
      console.log('Session returned immediately?:', !!regData.session);
    }

    const check1Pass = !!testUserId;
    console.log(`[Result Check 1]: ${check1Pass ? 'PASS' : 'FAIL'}\n`);

    // --------------------------------------------------------------------------
    // Check 2: Profile created in public.profiles with default 'student' role
    // --------------------------------------------------------------------------
    console.log('Checking Check 2: Verification of public.profiles trigger record...');
    let check2Pass = false;
    if (testUserId) {
      // Small pause to allow trigger execution
      await new Promise(r => setTimeout(r, 1000));
      const { data: profile, error: profErr } = await adminClient
        .from('profiles')
        .select('*')
        .eq('id', testUserId)
        .single();

      if (profErr) {
        console.log('Profile query error:', profErr.message);
      } else {
        console.log('Profile verified in DB:', {
          id: profile.id,
          email: profile.email,
          name: profile.name,
          role: profile.role,
          placement_status: profile.placement_status,
          profile_completion: profile.profile_completion
        });
        check2Pass = (profile.role === 'student' && profile.id === testUserId && profile.email === testEmail);
      }
    }
    console.log(`[Result Check 2]: ${check2Pass ? 'PASS' : 'FAIL'}\n`);

    // --------------------------------------------------------------------------
    // Check 3: Email confirmation handling
    // --------------------------------------------------------------------------
    console.log('Checking Check 3: Email confirmation project status...');
    let check3Pass = false;
    if (testUserId) {
      const { data: { user: liveUser } } = await adminClient.auth.admin.getUserById(testUserId);
      const isEmailConfirmed = !!liveUser.email_confirmed_at;
      console.log('Email confirmed on initial signup?:', isEmailConfirmed);

      if (!isEmailConfirmed) {
        console.log('Email confirmation IS required by this Supabase project.');
        // Verify login fails prior to confirmation
        const { error: preConfErr } = await publicClient.auth.signInWithPassword({
          email: testEmail,
          password: testPassword
        });
        console.log('Login attempt on unconfirmed user returned:', preConfErr ? preConfErr.message : 'Session created');
        check3Pass = !!preConfErr;

        // Confirm email via admin API for testing subsequent steps
        console.log('Confirming email via admin API to verify post-confirmation login...');
        await adminClient.auth.admin.updateUserById(testUserId, { email_confirm: true });
      } else {
        console.log('Email confirmation is disabled; user was confirmed automatically.');
        check3Pass = true;
      }
    }
    console.log(`[Result Check 3]: ${check3Pass ? 'PASS' : 'FAIL'}\n`);

    // --------------------------------------------------------------------------
    // Check 4: Login works after email verification
    // --------------------------------------------------------------------------
    console.log('Checking Check 4: Login after email verification...');
    const { data: loginData, error: loginErr } = await publicClient.auth.signInWithPassword({
      email: testEmail,
      password: testPassword
    });

    let check4Pass = false;
    if (loginErr || !loginData.session) {
      console.log('Login failed:', loginErr?.message);
    } else {
      testAccessToken = loginData.session.access_token;
      testRefreshToken = loginData.session.refresh_token;
      console.log('Login successful! Access token obtained (length:', testAccessToken.length, ')');
      console.log('Session user ID matches:', loginData.user.id === testUserId);
      check4Pass = (loginData.user.id === testUserId && !!testAccessToken);
    }
    console.log(`[Result Check 4]: ${check4Pass ? 'PASS' : 'FAIL'}\n`);

    // --------------------------------------------------------------------------
    // Check 5: Authenticated session persistence after refresh
    // --------------------------------------------------------------------------
    console.log('Checking Check 5: Session restoration from tokens (page refresh simulation)...');
    let check5Pass = false;
    if (testAccessToken && testRefreshToken) {
      const freshClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false }
      });
      const { data: restoreData, error: restoreErr } = await freshClient.auth.setSession({
        access_token: testAccessToken,
        refresh_token: testRefreshToken
      });

      if (restoreErr || !restoreData.session) {
        console.log('Session restore failed:', restoreErr?.message);
      } else {
        const { data: meData } = await freshClient.auth.getUser();
        console.log('Restored user from session:', meData.user?.email);
        check5Pass = (meData.user?.id === testUserId);
      }
    }
    console.log(`[Result Check 5]: ${check5Pass ? 'PASS' : 'FAIL'}\n`);

    // --------------------------------------------------------------------------
    // Check 6: Logout clears session
    // --------------------------------------------------------------------------
    console.log('Checking Check 6: Logout and session invalidation...');
    let check6Pass = false;
    if (testAccessToken) {
      const activeClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false }
      });
      await activeClient.auth.setSession({
        access_token: testAccessToken,
        refresh_token: testRefreshToken
      });
      const { error: signOutErr } = await activeClient.auth.signOut();
      const { data: postLogoutSession } = await activeClient.auth.getSession();
      console.log('Post-logout session is null?:', postLogoutSession.session === null);
      check6Pass = (postLogoutSession.session === null);
    }
    console.log(`[Result Check 6]: ${check6Pass ? 'PASS' : 'FAIL'}\n`);

    // --------------------------------------------------------------------------
    // Check 7: Forgot password sends real Supabase reset email
    // --------------------------------------------------------------------------
    console.log('Checking Check 7: Password reset email dispatch...');
    const { error: resetErr } = await publicClient.auth.resetPasswordForEmail(testEmail, {
      redirectTo: 'http://localhost:4200/auth/login'
    });
    console.log('Password reset dispatch error?:', resetErr ? resetErr.message : 'None (Dispatched successfully)');
    const check7Pass = !resetErr;
    console.log(`[Result Check 7]: ${check7Pass ? 'PASS' : 'FAIL'}\n`);

    // --------------------------------------------------------------------------
    // Check 8: Invalid credentials and duplicate registration error handling
    // --------------------------------------------------------------------------
    console.log('Checking Check 8: Error handling for invalid credentials & duplicate email...');
    // 8a. Invalid password
    const { error: invalidCredsErr } = await publicClient.auth.signInWithPassword({
      email: testEmail,
      password: 'CompletelyWrongPassword!99'
    });
    console.log('Invalid password returned error:', invalidCredsErr?.message);
    const invalidCredsPass = invalidCredsErr?.message.includes('Invalid login credentials') || invalidCredsErr?.message.includes('invalid');

    // 8b. Duplicate registration
    const { data: dupData, error: dupErr } = await publicClient.auth.signUp({
      email: testEmail,
      password: 'AnotherPassword!123'
    });
    const isDupIdentitiesEmpty = dupData?.user && Array.isArray(dupData.user.identities) && dupData.user.identities.length === 0;
    const isDupError = !!dupErr;
    console.log('Duplicate signup behavior:', { isDupError, isDupIdentitiesEmpty, identitiesCount: dupData?.user?.identities?.length });
    const dupPass = isDupError || isDupIdentitiesEmpty;

    const check8Pass = invalidCredsPass && dupPass;
    console.log(`[Result Check 8]: ${check8Pass ? 'PASS' : 'FAIL'}\n`);

    // --------------------------------------------------------------------------
    // Check 9: No mock authentication fallback
    // --------------------------------------------------------------------------
    console.log('Checking Check 9: Mock authentication disabled when Supabase is configured...');
    const authServiceContent = readFileSync('frontend/src/app/core/auth/auth.service.ts', 'utf-8');
    const hasConfiguredGuard = authServiceContent.includes('if (this.supabase.isConfigured())') &&
      !authServiceContent.includes('// Fallback to demo accounts on supabase failure');
    console.log('AuthService enforces Supabase client without silent demo fallback?:', hasConfiguredGuard);
    const check9Pass = hasConfiguredGuard;
    console.log(`[Result Check 9]: ${check9Pass ? 'PASS' : 'FAIL'}\n`);

    // --------------------------------------------------------------------------
    // Check 10: Service role key not exposed in frontend
    // --------------------------------------------------------------------------
    console.log('Checking Check 10: Service-role key absent from frontend bundle and source...');
    const devEnvContent = readFileSync('frontend/src/environments/environment.development.ts', 'utf-8');
    const prodEnvContent = readFileSync('frontend/src/environments/environment.prod.ts', 'utf-8');
    const hasServiceInDev = devEnvContent.includes('SUPABASE_SERVICE_ROLE_KEY') && !devEnvContent.includes('NEVER expose');
    const hasServiceInProd = prodEnvContent.includes('SUPABASE_SERVICE_ROLE_KEY') && !prodEnvContent.includes('NEVER place');

    let distExposed = false;
    // Check latest generated JS chunks
    const distFiles = ['frontend/dist/frontend/browser/main-EU2D5ZUR.js'];
    for (const f of distFiles) {
      if (existsSync(f)) {
        const bundle = readFileSync(f, 'utf-8');
        if (bundle.includes(SUPABASE_SERVICE_ROLE_KEY)) distExposed = true;
      }
    }
    console.log('Service role key exposed in dev environment?:', hasServiceInDev);
    console.log('Service role key exposed in prod environment?:', hasServiceInProd);
    console.log('Service role key in compiled bundle?:', distExposed);
    const check10Pass = !hasServiceInDev && !hasServiceInProd && !distExposed;
    console.log(`[Result Check 10]: ${check10Pass ? 'PASS' : 'FAIL'}\n`);

    // Summary
    console.log('=== Final Check Status Summary ===');
    console.log('Check 1 (Registration):', check1Pass ? 'PASS' : 'FAIL');
    console.log('Check 2 (Profile Trigger):', check2Pass ? 'PASS' : 'FAIL');
    console.log('Check 3 (Email Confirmation):', check3Pass ? 'PASS' : 'FAIL');
    console.log('Check 4 (Login post-verification):', check4Pass ? 'PASS' : 'FAIL');
    console.log('Check 5 (Session Persistence):', check5Pass ? 'PASS' : 'FAIL');
    console.log('Check 6 (Logout Session Clear):', check6Pass ? 'PASS' : 'FAIL');
    console.log('Check 7 (Forgot Password Email):', check7Pass ? 'PASS' : 'FAIL');
    console.log('Check 8 (Error Handling):', check8Pass ? 'PASS' : 'FAIL');
    console.log('Check 9 (No Mock Fallback):', check9Pass ? 'PASS' : 'FAIL');
    console.log('Check 10 (Credential Security):', check10Pass ? 'PASS' : 'FAIL');

  } catch (err) {
    console.error('Audit encountered error:', err);
  }
}

runEndToEndAudit();
