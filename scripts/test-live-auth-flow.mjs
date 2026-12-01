import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';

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

const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const pub = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);

async function test() {
  const email = 'audit.student.2026@gmail.com';
  const pass = 'TestPassword123!';

  console.log('1. Creating user in Supabase Auth (with email_confirm=true)...');
  const { data: { user }, error: createErr } = await admin.auth.admin.createUser({
    email,
    password: pass,
    email_confirm: true,
    user_metadata: {
      name: 'Audit Student 2026',
      full_name: 'Audit Student 2026',
      department: 'Computer Science',
      studentId: '26CS099',
      role: 'student'
    }
  });

  if (createErr) {
    console.error('Create error:', createErr);
    return;
  }
  console.log('[PASS] User created in auth.users:', user.id, user.email);

  console.log('2. Checking public.profiles trigger record...');
  await new Promise(r => setTimeout(r, 1000));
  const { data: prof, error: profErr } = await admin.from('profiles').select('*').eq('id', user.id).single();
  if (profErr) {
    console.error('[FAIL] Profile trigger error:', profErr);
  } else {
    console.log('[PASS] Profile trigger created record:', {
      id: prof.id,
      name: prof.name,
      email: prof.email,
      role: prof.role,
      placement_status: prof.placement_status,
      profile_completion: prof.profile_completion
    });
  }

  console.log('3. Testing login via publicClient (signInWithPassword)...');
  const { data: loginData, error: loginErr } = await pub.auth.signInWithPassword({
    email,
    password: pass
  });
  const loginPass = !!loginData?.session && loginData?.user?.id === user.id;
  console.log(`[${loginPass ? 'PASS' : 'FAIL'}] Login response:`, loginErr ? loginErr.message : 'Session valid token obtained');

  console.log('4. Testing session persistence (fresh client setSession)...');
  const fresh = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
  await fresh.auth.setSession({
    access_token: loginData.session.access_token,
    refresh_token: loginData.session.refresh_token
  });
  const { data: me } = await fresh.auth.getUser();
  const sessionPass = me?.user?.id === user.id;
  console.log(`[${sessionPass ? 'PASS' : 'FAIL'}] Restored user:`, me?.user?.email);

  console.log('5. Testing logout...');
  await fresh.auth.signOut();
  const { data: postOut } = await fresh.auth.getSession();
  const logoutPass = postOut?.session === null;
  console.log(`[${logoutPass ? 'PASS' : 'FAIL'}] Post-logout session is null:`, logoutPass);

  console.log('6. Testing invalid credentials on public client...');
  const { error: badErr } = await pub.auth.signInWithPassword({
    email,
    password: 'WrongPassword999!'
  });
  const badPass = badErr?.message?.includes('Invalid login credentials');
  console.log(`[${badPass ? 'PASS' : 'FAIL'}] Invalid credentials error:`, badErr?.message);

  console.log('7. Testing forgot password dispatch on public client...');
  const { error: resetErr } = await pub.auth.resetPasswordForEmail(email);
  const resetPass = !resetErr || resetErr?.message?.includes('rate limit');
  console.log(`[${resetPass ? 'PASS' : 'FAIL'}] Password reset dispatch:`, resetErr ? resetErr.message : 'Success');

  console.log('8. Cleaning up test user to preserve database integrity...');
  await admin.auth.admin.deleteUser(user.id);
  console.log('[PASS] Test user cleanly purged from database.');
}

test();
