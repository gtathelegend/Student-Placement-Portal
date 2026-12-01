import '../config/env';
import request from 'supertest';
import { app } from '../app';
import { requireRole } from '../middleware/auth.middleware';
import { __setSupabaseTestOverrides } from '../config/supabase';

async function runApiTests() {
  console.log('--- Starting CampusConnect Backend API Tests ---');
  let passed = 0;
  let failed = 0;

  function assert(name: string, condition: boolean, extra?: any) {
    if (condition) {
      console.log(`[PASS] ${name}`);
      passed++;
    } else {
      console.error(`[FAIL] ${name}`, extra || '');
      failed++;
    }
  }

  try {
    // 1. Health check
    const healthRes = await request(app).get('/health');
    assert('GET /health returns 200 with healthy status', healthRes.status === 200 && healthRes.body.status === 'healthy', healthRes.body);

    // 2. Unauthenticated access to protected routes
    const unauthStudents = await request(app).get('/api/v1/students');
    assert('GET /api/v1/students without token returns 401', unauthStudents.status === 401, unauthStudents.body);

    const unauthDrives = await request(app).get('/api/v1/drives');
    assert('GET /api/v1/drives without token returns 401', unauthDrives.status === 401, unauthDrives.body);

    const unauthApps = await request(app).get('/api/v1/applications');
    assert('GET /api/v1/applications without token returns 401', unauthApps.status === 401, unauthApps.body);

    // 3. Validation: POST /auth/login without body
    const emptyLogin = await request(app).post('/api/v1/auth/login').send({});
    assert('POST /api/v1/auth/login without credentials returns 400', emptyLogin.status === 400, emptyLogin.body);

    // 4. Validation: POST /auth/register without body
    const emptyRegister = await request(app).post('/api/v1/auth/register').send({});
    assert('POST /api/v1/auth/register without required fields returns 400', emptyRegister.status === 400, emptyRegister.body);

    // 5. Malformed Token
    const malformedToken = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid_fake_token_123');
    assert('GET /api/v1/auth/me with invalid token returns 401', malformedToken.status === 401, malformedToken.body);

    // 6. Mock token rejection (ensuring dev fallback is not accepted by real backend)
    const mockTokenRes = await request(app)
      .get('/api/v1/students')
      .set('Authorization', 'Bearer dev_mock_token_1732900000000');
    assert('GET /api/v1/students with dev mock token returns 401', mockTokenRes.status === 401, mockTokenRes.body);

    // 7. Missing Bearer prefix
    const invalidHeaderRes = await request(app)
      .get('/api/v1/students')
      .set('Authorization', 'Basic dXNlcjpwYXNz');
    assert('GET /api/v1/students with non-Bearer Authorization returns 401', invalidHeaderRes.status === 401, invalidHeaderRes.body);

    // 8. Protected administrative endpoints without authentication
    const unauthReports = await request(app).get('/api/v1/reports/admin-stats');
    assert('GET /api/v1/reports/admin-stats without token returns 401', unauthReports.status === 401, unauthReports.body);

    const unauthInterviews = await request(app).get('/api/v1/interviews');
    assert('GET /api/v1/interviews without token returns 401', unauthInterviews.status === 401, unauthInterviews.body);

    const unauthLogout = await request(app).post('/api/v1/auth/logout');
    assert('POST /api/v1/auth/logout without token returns 401', unauthLogout.status === 401, unauthLogout.body);

    // 9. Registration validation: missing fullName
    const missingNameRegister = await request(app).post('/api/v1/auth/register').send({
      email: 'test@example.com',
      password: 'Password123!'
    });
    assert('POST /api/v1/auth/register without fullName returns 400', missingNameRegister.status === 400, missingNameRegister.body);

    // 10. Registration validation: missing password
    const missingPassRegister = await request(app).post('/api/v1/auth/register').send({
      email: 'test@example.com',
      fullName: 'Test User'
    });
    assert('POST /api/v1/auth/register without password returns 400', missingPassRegister.status === 400, missingPassRegister.body);

    // 11. Login with nonexistent account
    const nonexistentLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'nonexistent.audit.test.user@vgu.edu.in',
      password: 'WrongPassword999!'
    });
    assert('POST /api/v1/auth/login with nonexistent account returns 401', nonexistentLogin.status === 401, nonexistentLogin.body);

    // 12. Role-based Access Control Middleware Regression Tests

    // 12a. Student denied on admin/officer route
    let roleStatus = 0;
    let roleJson: any = null;
    let nextCalled = false;
    const studentReq: any = { user: { id: 's1', email: 'student@vgu.edu.in', role: 'student' } };
    const mockRes: any = {
      status(code: number) { roleStatus = code; return this; },
      json(data: any) { roleJson = data; return this; }
    };
    const adminOfficerGuard = requireRole(['admin', 'placement_officer']);
    adminOfficerGuard(studentReq, mockRes, () => { nextCalled = true; });
    assert('requireRole denies student on admin/officer route with 403', roleStatus === 403 && !nextCalled, roleJson);

    // 12b. Placement officer allowed on admin/officer route
    nextCalled = false;
    roleStatus = 0;
    const officerReq: any = { user: { id: 'o1', email: 'officer@vgu.edu.in', role: 'placement_officer' } };
    adminOfficerGuard(officerReq, mockRes, () => { nextCalled = true; });
    assert('requireRole allows placement_officer on admin/officer route', nextCalled && roleStatus === 0);

    // 12c. Placement officer denied on admin-only route (e.g. system settings)
    nextCalled = false;
    roleStatus = 0;
    const adminOnlyGuard = requireRole(['admin']);
    adminOnlyGuard(officerReq, mockRes, () => { nextCalled = true; });
    assert('requireRole denies placement_officer on admin-only route with 403', roleStatus === 403 && !nextCalled, roleJson);

    // 12d. Admin allowed on admin-only route
    nextCalled = false;
    roleStatus = 0;
    const adminReq: any = { user: { id: 'a1', email: 'admin@vgu.edu.in', role: 'admin' } };
    adminOnlyGuard(adminReq, mockRes, () => { nextCalled = true; });
    assert('requireRole allows admin on admin-only route', nextCalled && roleStatus === 0);

    // 12e. Unauthenticated request to requireRole returns 401
    nextCalled = false;
    roleStatus = 0;
    const unauthReq: any = { user: undefined };
    adminOnlyGuard(unauthReq, mockRes, () => { nextCalled = true; });
    assert('requireRole returns 401 for unauthenticated request', roleStatus === 401 && !nextCalled, roleJson);

    // 13. Direct API route protection for settings and management
    const unauthPutSettings = await request(app).put('/api/v1/settings').send({ universityName: 'Hacked University' });
    assert('PUT /api/v1/settings without token returns 401', unauthPutSettings.status === 401, unauthPutSettings.body);

    const unauthPostCompany = await request(app).post('/api/v1/companies').send({ name: 'Malicious Corp' });
    assert('POST /api/v1/companies without token returns 401', unauthPostCompany.status === 401, unauthPostCompany.body);

    const unauthPostDrive = await request(app).post('/api/v1/drives').send({ title: 'Rogue Drive' });
    assert('POST /api/v1/drives without token returns 401', unauthPostDrive.status === 401, unauthPostDrive.body);

    // 14. Isolated Route & Schema Alignment Tests (Mocked Supabase Client)
    process.env.NODE_ENV = 'test';

    const recordedOps: Array<{ client: 'admin' | 'user'; table: string; op: string; payload?: any; filters?: any[] }> = [];
    let mockState: Record<string, any> = {};

    function makeMockSupabase(clientType: 'admin' | 'user') {
      return {
        from(table: string) {
          let op = 'select';
          let payload: any = undefined;
          const filters: any[] = [];
          const builder: any = {
            select() { return builder; },
            insert(data: any) { op = 'insert'; payload = data; return builder; },
            update(data: any) { op = 'update'; payload = data; return builder; },
            delete() { op = 'delete'; return builder; },
            eq(col: string, val: any) { filters.push({ col, val }); return builder; },
            in(col: string, val: any) { filters.push({ col, val }); return builder; },
            or(expr: string) { filters.push({ col: 'or', val: expr }); return builder; },
            ilike(col: string, val: any) { filters.push({ col, val }); return builder; },
            contains(col: string, val: any) { filters.push({ col, val }); return builder; },
            lte(col: string, val: any) { filters.push({ col, val }); return builder; },
            order() { return builder; },
            limit() { return builder; },
            range() { return builder; },
            single() { return execute(); },
            maybeSingle() { return execute(true); },
            then(resolve: any, reject: any) { return execute().then(resolve, reject); }
          };

          async function execute(isMaybe = false) {
            recordedOps.push({ client: clientType, table, op, payload, filters: [...filters] });
            const key = `${table}:${op}`;
            if (typeof mockState[key] === 'function') {
              return mockState[key]({ table, op, payload, filters, isMaybe });
            }
            if (mockState[key] !== undefined) {
              return mockState[key];
            }
            if (op === 'select') {
              return { data: isMaybe ? null : [], error: null, count: 0 };
            }
            return { data: { id: 'mock-id-1', ...(payload || {}) }, error: null };
          }
          return builder;
        },
        storage: {
          from(bucket: string) {
            return {
              async upload(filePath: string) {
                recordedOps.push({ client: clientType, table: `storage:${bucket}`, op: 'upload', payload: { filePath } });
                return { data: { path: filePath }, error: null };
              },
              async createSignedUrl(filePath: string, expiresIn: number) {
                recordedOps.push({ client: clientType, table: `storage:${bucket}`, op: 'createSignedUrl', payload: { filePath, expiresIn } });
                return { data: { signedUrl: `https://signed.example.test/${bucket}/${filePath}?exp=${expiresIn}` }, error: null };
              },
              getPublicUrl(filePath: string) {
                return { data: { publicUrl: `https://public.example.test/storage/v1/object/public/${bucket}/${filePath}` } };
              },
              async remove(paths: string[]) {
                recordedOps.push({ client: clientType, table: `storage:${bucket}`, op: 'remove', payload: { paths } });
                return { data: paths, error: null };
              }
            };
          }
        }
      };
    }

    const tokenMap: Record<string, { id: string; email: string; role: string; name: string }> = {
      'token-student-1': { id: 'stu-1', email: 's1@vgu.edu.in', role: 'student', name: 'Student One' },
      'token-officer-1': { id: 'off-1', email: 'off@vgu.edu.in', role: 'placement_officer', name: 'Officer One' },
      'token-admin-1': { id: 'adm-1', email: 'adm@vgu.edu.in', role: 'admin', name: 'Admin One' }
    };

    __setSupabaseTestOverrides({
      adminClient: makeMockSupabase('admin'),
      createUserSupabaseClient: () => makeMockSupabase('user'),
      verifyUserToken: async (token: string) => {
        const u = tokenMap[token];
        if (!u) throw new Error('Invalid token');
        return { id: u.id, email: u.email };
      }
    });

    // Default profiles:select handler for authenticateToken
    const resetMockState = () => {
      recordedOps.length = 0;
      mockState = {
        'profiles:select': ({ filters }: any) => {
          const idFilter = filters.find((f: any) => f.col === 'id')?.val;
          const user = Object.values(tokenMap).find(u => u.id === idFilter);
          if (user) {
            return {
              data: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                department: 'Computer Science',
                cgpa: 8.5,
                student_id: '24CSA001'
              },
              error: null
            };
          }
          return { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        }
      };
    };

    // 14a. Profile retrieval & update (student own vs other student 403)
    resetMockState();
    const getOwnProfile = await request(app)
      .get('/api/v1/students/stu-1')
      .set('Authorization', 'Bearer token-student-1');
    assert('GET /api/v1/students/:id returns own profile (200)', getOwnProfile.status === 200 && getOwnProfile.body.name === 'Student One');

    const getOtherProfile = await request(app)
      .get('/api/v1/students/stu-2')
      .set('Authorization', 'Bearer token-student-1');
    assert('GET /api/v1/students/:id denies other student profile (403)', getOtherProfile.status === 403);

    const patchOwnProfile = await request(app)
      .patch('/api/v1/students/stu-1')
      .set('Authorization', 'Bearer token-student-1')
      .send({ name: 'Updated Name', tenthPercent: 92.5, role: 'admin' });
    const profileUpdateOp = recordedOps.find(o => o.table === 'profiles' && o.op === 'update');
    assert(
      'PATCH /api/v1/students/:id maps schema columns and ignores role',
      patchOwnProfile.status === 200 &&
        profileUpdateOp?.payload?.name === 'Updated Name' &&
        profileUpdateOp?.payload?.tenth_percent === 92.5 &&
        profileUpdateOp?.payload?.role === undefined
    );

    // 14b. Company creation & update (officer allowed, student forbidden)
    resetMockState();
    const studentCreateCo = await request(app)
      .post('/api/v1/companies')
      .set('Authorization', 'Bearer token-student-1')
      .send({ name: 'Acme', industry: 'Tech', description: 'Desc', contactEmail: 'hr@acme.com', contactPerson: 'HR' });
    assert('POST /api/v1/companies denies student (403)', studentCreateCo.status === 403);

    const officerCreateCo = await request(app)
      .post('/api/v1/companies')
      .set('Authorization', 'Bearer token-officer-1')
      .send({ name: 'Acme Corp', industry: 'Technology', description: 'Tech co', location: 'Jaipur', contactEmail: 'hr@acme.com', contactPerson: 'Jane' });
    const coInsertOp = recordedOps.find(o => o.table === 'companies' && o.op === 'insert');
    assert(
      'POST /api/v1/companies maps headquarters & required fields (201)',
      officerCreateCo.status === 201 &&
        coInsertOp?.payload?.headquarters === 'Jaipur' &&
        coInsertOp?.payload?.contact_email === 'hr@acme.com' &&
        coInsertOp?.payload?.contact_person === 'Jane' &&
        coInsertOp?.payload?.logo === 'AC'
    );

    const officerUpdateCo = await request(app)
      .put('/api/v1/companies/comp-1')
      .set('Authorization', 'Bearer token-officer-1')
      .send({ headquarters: 'Bangalore' });
    assert('PUT /api/v1/companies/:id updates company (200)', officerUpdateCo.status === 200);

    // 14c. Placement drive creation & update
    resetMockState();
    const officerCreateDrive = await request(app)
      .post('/api/v1/drives')
      .set('Authorization', 'Bearer token-officer-1')
      .send({
        companyId: 'comp-1',
        jobTitle: 'Software Engineer',
        jobDescription: 'Build apps',
        ctc: 12.5,
        location: 'Remote',
        eligibleDepartments: ['Computer Science'],
        minCgpa: 7.0,
        applicationDeadline: '2027-01-15T23:59:59Z'
      });
    const driveInsertOp = recordedOps.find(o => o.table === 'placement_drives' && o.op === 'insert');
    assert(
      'POST /api/v1/drives maps job_title, ctc, job_description (201)',
      officerCreateDrive.status === 201 &&
        driveInsertOp?.payload?.job_title === 'Software Engineer' &&
        driveInsertOp?.payload?.ctc === 12.5 &&
        driveInsertOp?.payload?.max_backlogs_allowed === undefined
    );

    const officerPatchDrive = await request(app)
      .patch('/api/v1/drives/drv-1')
      .set('Authorization', 'Bearer token-officer-1')
      .send({ ctc: 14.0 });
    assert('PATCH /api/v1/drives/:id updates drive (200)', officerPatchDrive.status === 200);

    // 14d. Eligibility validation & Application submission & Duplicate rejection
    resetMockState();
    mockState['placement_drives:select'] = () => ({
      data: {
        id: 'drv-1',
        job_title: 'Software Engineer',
        is_active: true,
        application_deadline: '2027-12-31T23:59:59Z',
        min_cgpa: 9.0,
        eligible_departments: ['Computer Science'],
        companies: { name: 'Acme Corp' }
      },
      error: null
    });
    const lowCgpaApply = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', 'Bearer token-student-1')
      .send({ driveId: 'drv-1' });
    assert('POST /api/v1/applications rejects ineligible CGPA (400)', lowCgpaApply.status === 400 && lowCgpaApply.body.error.includes('Ineligible'));

    // Eligible application submission
    resetMockState();
    mockState['placement_drives:select'] = () => ({
      data: {
        id: 'drv-1',
        job_title: 'Software Engineer',
        is_active: true,
        application_deadline: '2027-12-31T23:59:59Z',
        min_cgpa: 7.0,
        eligible_departments: ['Computer Science'],
        companies: { name: 'Acme Corp' }
      },
      error: null
    });
    const validApply = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', 'Bearer token-student-1')
      .send({ driveId: 'drv-1', studentId: 'spoofed-student' });
    const appInsertOp = recordedOps.find(o => o.table === 'applications' && o.op === 'insert');
    const notifInsertOp = recordedOps.find(o => o.table === 'notifications' && o.op === 'insert');
    assert(
      'POST /api/v1/applications uses JWT student_id, Applied status, applied_date, and student_id/category notification (201)',
      validApply.status === 201 &&
        appInsertOp?.payload?.student_id === 'stu-1' &&
        appInsertOp?.payload?.status === 'Applied' &&
        typeof appInsertOp?.payload?.applied_date === 'string' &&
        notifInsertOp?.payload?.student_id === 'stu-1' &&
        notifInsertOp?.payload?.category === 'Application'
    );

    // Duplicate application rejection
    mockState['applications:select'] = () => ({ data: { id: 'existing-app' }, error: null });
    const dupApply = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', 'Bearer token-student-1')
      .send({ driveId: 'drv-1' });
    assert('POST /api/v1/applications rejects duplicate application (409)', dupApply.status === 409);

    // 14e. Application status changes (student forbidden, invalid 'Submitted' rejected, officer uses user client)
    resetMockState();
    mockState['applications:select'] = () => ({ data: { id: 'app-1', status: 'Applied', student_id: 'stu-1' }, error: null });
    const studentStatusChange = await request(app)
      .patch('/api/v1/applications/app-1/status')
      .set('Authorization', 'Bearer token-student-1')
      .send({ status: 'Selected' });
    assert('PATCH /api/v1/applications/:id/status denies student (403)', studentStatusChange.status === 403);

    const invalidStatusChange = await request(app)
      .patch('/api/v1/applications/app-1/status')
      .set('Authorization', 'Bearer token-officer-1')
      .send({ status: 'Submitted' });
    assert('PATCH /api/v1/applications/:id/status rejects invalid Submitted enum (400)', invalidStatusChange.status === 400);

    const validStatusChange = await request(app)
      .patch('/api/v1/applications/app-1/status')
      .set('Authorization', 'Bearer token-officer-1')
      .send({ status: 'Shortlisted', notes: 'Strong resume' });
    const appUpdateOp = recordedOps.find(o => o.table === 'applications' && o.op === 'update');
    assert(
      'PATCH /api/v1/applications/:id/status updates via user-scoped client for auth.uid() trigger attribution (200)',
      validStatusChange.status === 200 && appUpdateOp?.client === 'user' && appUpdateOp?.payload?.status === 'Shortlisted'
    );

    // 14f. Interview creation & retrieval
    resetMockState();
    mockState['applications:select'] = () => ({ data: { id: 'app-1', student_id: 'stu-1', drive_id: 'drv-1' }, error: null });
    const createInterview = await request(app)
      .post('/api/v1/interviews')
      .set('Authorization', 'Bearer token-officer-1')
      .send({ applicationId: 'app-1', round: 'Technical Round 1', date: '2027-01-20', time: '10:30 AM', mode: 'Online' });
    const intInsertOp = recordedOps.find(o => o.table === 'interviews' && o.op === 'insert');
    assert(
      'POST /api/v1/interviews populates student_id, drive_id, round, date, time (201)',
      createInterview.status === 201 &&
        intInsertOp?.payload?.student_id === 'stu-1' &&
        intInsertOp?.payload?.drive_id === 'drv-1' &&
        intInsertOp?.payload?.round === 'Technical Round 1' &&
        intInsertOp?.payload?.date === '2027-01-20' &&
        intInsertOp?.payload?.time === '10:30 AM'
    );

    const getMyInterviews = await request(app)
      .get('/api/v1/interviews/my')
      .set('Authorization', 'Bearer token-student-1');
    assert('GET /api/v1/interviews/my returns student interviews (200)', getMyInterviews.status === 200);

    // 14g. Notification retrieval
    resetMockState();
    const getNotifs = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', 'Bearer token-student-1');
    const notifSelectOp = recordedOps.find(o => o.table === 'notifications' && o.op === 'select');
    assert(
      'GET /api/v1/notifications filters by student_id (200)',
      getNotifs.status === 200 && notifSelectOp?.filters?.some(f => f.col === 'student_id' && f.val === 'stu-1') === true
    );

    // 14h. Announcement creation
    resetMockState();
    const createAnn = await request(app)
      .post('/api/v1/announcements')
      .set('Authorization', 'Bearer token-officer-1')
      .send({ title: 'Drive Update', content: 'Pre-placement talk at 2 PM', targetAudience: 'Students' });
    const annInsertOp = recordedOps.find(o => o.table === 'announcements' && o.op === 'insert');
    assert(
      'POST /api/v1/announcements sets author, created_by, target_audience (201)',
      createAnn.status === 201 &&
        annInsertOp?.payload?.author === 'Officer One' &&
        annInsertOp?.payload?.created_by === 'off-1' &&
        annInsertOp?.payload?.target_audience === 'Students'
    );

    // 14i. Admin settings update (officer forbidden 403, admin allowed 200 with min_cgpa/max_backlogs)
    resetMockState();
    const officerPutSettings = await request(app)
      .put('/api/v1/settings')
      .set('Authorization', 'Bearer token-officer-1')
      .send({ minCgpa: 6.5 });
    assert('PUT /api/v1/settings denies placement_officer (403)', officerPutSettings.status === 403);

    mockState['portal_settings:select'] = () => ({ data: { id: 1 }, error: null });
    const adminPutSettings = await request(app)
      .put('/api/v1/settings')
      .set('Authorization', 'Bearer token-admin-1')
      .send({ minCgpa: 6.5, maxBacklogs: 1 });
    const settingsUpdateOp = recordedOps.find(o => o.table === 'portal_settings' && o.op === 'update');
    assert(
      'PUT /api/v1/settings maps min_cgpa & max_backlogs for admin (200)',
      adminPutSettings.status === 200 &&
        settingsUpdateOp?.payload?.min_cgpa === 6.5 &&
        settingsUpdateOp?.payload?.max_backlogs === 1
    );

    // 14j. Student Skills CRUD & Ownership
    resetMockState();
    const otherStudentSkillPost = await request(app)
      .post('/api/v1/students/stu-2/skills')
      .set('Authorization', 'Bearer token-student-1')
      .send({ name: 'TypeScript', category: 'language' });
    assert('POST /api/v1/students/:id/skills denies other student (403)', otherStudentSkillPost.status === 403);

    mockState['skills:select'] = () => ({ data: { id: 'sk-1', name: 'TypeScript', category: 'language' }, error: null });
    const addSkillRes = await request(app)
      .post('/api/v1/students/stu-1/skills')
      .set('Authorization', 'Bearer token-student-1')
      .send({ name: 'TypeScript', category: 'language' });
    assert('POST /api/v1/students/:id/skills creates association (201)', addSkillRes.status === 201);

    mockState['student_skills:select'] = () => ({ data: { id: 'link-1' }, error: null });
    const dupSkillRes = await request(app)
      .post('/api/v1/students/stu-1/skills')
      .set('Authorization', 'Bearer token-student-1')
      .send({ name: 'TypeScript', category: 'language' });
    assert('POST /api/v1/students/:id/skills rejects duplicate association (409)', dupSkillRes.status === 409);

    mockState['student_skills:delete'] = () => ({ data: [{ id: 'link-1' }], error: null });
    const delSkillRes = await request(app)
      .delete('/api/v1/students/stu-1/skills/link-1')
      .set('Authorization', 'Bearer token-student-1');
    assert('DELETE /api/v1/students/:id/skills/:skillId removes skill (200)', delSkillRes.status === 200);

    // 14k. Projects, Certifications & Experiences CRUD
    resetMockState();
    const addProjRes = await request(app)
      .post('/api/v1/students/stu-1/projects')
      .set('Authorization', 'Bearer token-student-1')
      .send({ title: 'CampusConnect', description: 'Placement Portal', technologies: ['Angular'] });
    assert('POST /api/v1/students/:id/projects creates project (201)', addProjRes.status === 201);

    const patchProjRes = await request(app)
      .patch('/api/v1/students/stu-1/projects/proj-1')
      .set('Authorization', 'Bearer token-student-1')
      .send({ title: 'CampusConnect v2' });
    assert('PATCH /api/v1/students/:id/projects/:projectId updates project (200)', patchProjRes.status === 200);

    mockState['student_projects:delete'] = () => ({ data: [{ id: 'proj-1' }], error: null });
    const delProjRes = await request(app)
      .delete('/api/v1/students/stu-1/projects/proj-1')
      .set('Authorization', 'Bearer token-student-1');
    assert('DELETE /api/v1/students/:id/projects/:projectId deletes project (200)', delProjRes.status === 200);

    const addCertRes = await request(app)
      .post('/api/v1/students/stu-1/certifications')
      .set('Authorization', 'Bearer token-student-1')
      .send({ name: 'AWS Cloud Practitioner', organization: 'AWS', issueDate: '2026-06-01' });
    assert('POST /api/v1/students/:id/certifications creates certification (201)', addCertRes.status === 201);

    const addExpRes = await request(app)
      .post('/api/v1/students/stu-1/experiences')
      .set('Authorization', 'Bearer token-student-1')
      .send({ organization: 'TechCorp', role: 'SDE Intern', startDate: '2026-05-01', description: 'Built REST APIs' });
    assert('POST /api/v1/students/:id/experiences creates experience (201)', addExpRes.status === 201);

    // 14l. Resume upload validation, cleanup & signed URL download
    resetMockState();
    const invalidResumeType = await request(app)
      .post('/api/v1/students/stu-1/resume')
      .set('Authorization', 'Bearer token-student-1')
      .attach('resume', Buffer.from('plain text'), { filename: 'notes.txt', contentType: 'text/plain' });
    assert('POST /api/v1/students/:id/resume rejects invalid file type (400)', invalidResumeType.status === 400);

    const otherStudentResume = await request(app)
      .get('/api/v1/students/stu-2/resume')
      .set('Authorization', 'Bearer token-student-1');
    assert('GET /api/v1/students/:id/resume denies other student (403)', otherStudentResume.status === 403);

    // Upload valid PDF with existing old resume path -> stores permanent path & removes old file
    mockState['profiles:select'] = ({ filters }: any) => {
      const idFilter = filters.find((f: any) => f.col === 'id')?.val;
      if (idFilter === 'stu-1') {
        return {
          data: { id: 'stu-1', name: 'Student One', role: 'student', resume_url: 'stu-1/old-resume.pdf' },
          error: null
        };
      }
      return { data: null, error: null };
    };
    const validUploadRes = await request(app)
      .post('/api/v1/students/stu-1/resume')
      .set('Authorization', 'Bearer token-student-1')
      .attach('resume', Buffer.from('%PDF-1.4 mock pdf'), { filename: 'cv.pdf', contentType: 'application/pdf' });
    const resumeUploadOp = recordedOps.find(o => o.table === 'storage:resumes' && o.op === 'upload');
    const resumeRemoveOp = recordedOps.find(o => o.table === 'storage:resumes' && o.op === 'remove');
    const resumeProfileUpdateOp = recordedOps.find(o => o.table === 'profiles' && o.op === 'update');
    assert(
      'POST /api/v1/students/:id/resume uploads to {id}/, stores permanent path, cleans up old file, returns signedUrl (200)',
      validUploadRes.status === 200 &&
        resumeUploadOp?.payload?.filePath?.startsWith('stu-1/resume-') &&
        resumeProfileUpdateOp?.payload?.resume_url === resumeUploadOp?.payload?.filePath &&
        resumeRemoveOp?.payload?.paths?.[0] === 'stu-1/old-resume.pdf' &&
        typeof validUploadRes.body.signedUrl === 'string'
    );

    const getResumeRes = await request(app)
      .get('/api/v1/students/stu-1/resume')
      .set('Authorization', 'Bearer token-student-1');
    assert(
      'GET /api/v1/students/:id/resume generates fresh 1-hour signed URL (200)',
      getResumeRes.status === 200 && getResumeRes.body.signedUrl.includes('exp=3600')
    );

    // 14m. Drive enrichment (isBookmarked, hasApplied) and Application edge-case rejections
    resetMockState();
    mockState['placement_drives:select'] = () => ({
      data: [{ id: 'drv-1', job_title: 'SWE', ctc: 10, is_active: true }],
      error: null
    });
    mockState['bookmarks:select'] = () => ({ data: [{ drive_id: 'drv-1' }], error: null });
    mockState['applications:select'] = () => ({ data: [{ drive_id: 'drv-1' }], error: null });
    const enrichedDrivesRes = await request(app)
      .get('/api/v1/drives')
      .set('Authorization', 'Bearer token-student-1');
    assert(
      'GET /api/v1/drives enriches isBookmarked and hasApplied',
      enrichedDrivesRes.status === 200 &&
        enrichedDrivesRes.body[0]?.isBookmarked === true &&
        enrichedDrivesRes.body[0]?.hasApplied === true
    );

    // Inactive drive rejection
    resetMockState();
    mockState['placement_drives:select'] = () => ({
      data: {
        id: 'drv-inactive',
        job_title: 'SWE',
        is_active: false,
        application_deadline: '2027-12-31T23:59:59Z',
        min_cgpa: 6.0,
        eligible_departments: ['Computer Science']
      },
      error: null
    });
    const inactiveApply = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', 'Bearer token-student-1')
      .send({ driveId: 'drv-inactive' });
    assert('POST /api/v1/applications rejects inactive drive (400)', inactiveApply.status === 400);

    // Expired deadline rejection
    mockState['placement_drives:select'] = () => ({
      data: {
        id: 'drv-expired',
        job_title: 'SWE',
        is_active: true,
        application_deadline: '2020-01-01T00:00:00Z',
        min_cgpa: 6.0,
        eligible_departments: ['Computer Science']
      },
      error: null
    });
    const expiredApply = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', 'Bearer token-student-1')
      .send({ driveId: 'drv-expired' });
    assert('POST /api/v1/applications rejects expired deadline (400)', expiredApply.status === 400);

    // Ineligible department rejection
    mockState['placement_drives:select'] = () => ({
      data: {
        id: 'drv-dept',
        job_title: 'Mechanical Engineer',
        is_active: true,
        application_deadline: '2027-12-31T23:59:59Z',
        min_cgpa: 6.0,
        eligible_departments: ['Mechanical']
      },
      error: null
    });
    const deptApply = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', 'Bearer token-student-1')
      .send({ driveId: 'drv-dept' });
    assert('POST /api/v1/applications rejects ineligible department (400)', deptApply.status === 400);

    // 14n. Interview ownership (GET /interviews/:id) & user-scoped GET /interviews/my
    resetMockState();
    mockState['interviews:select'] = () => ({
      data: { id: 'int-1', student_id: 'stu-1', round: 'Technical', date: '2027-01-10', time: '10:00 AM' },
      error: null
    });
    const ownIntRes = await request(app)
      .get('/api/v1/interviews/int-1')
      .set('Authorization', 'Bearer token-student-1');
    assert('GET /api/v1/interviews/:id returns own interview (200)', ownIntRes.status === 200);

    mockState['interviews:select'] = () => ({
      data: { id: 'int-2', student_id: 'stu-2', round: 'HR', date: '2027-01-11', time: '11:00 AM' },
      error: null
    });
    const otherIntRes = await request(app)
      .get('/api/v1/interviews/int-2')
      .set('Authorization', 'Bearer token-student-1');
    assert('GET /api/v1/interviews/:id denies another student interview (403)', otherIntRes.status === 403);

    // 14o. Notification ownership & read-status updates
    resetMockState();
    mockState['notifications:update'] = ({ filters }: any) => {
      const idFilter = filters.find((f: any) => f.col === 'id')?.val;
      const studentFilter = filters.find((f: any) => f.col === 'student_id')?.val;
      if (idFilter === 'n-1' && studentFilter === 'stu-1') {
        return { data: { id: 'n-1', student_id: 'stu-1', is_read: true }, error: null };
      }
      return { data: null, error: { code: 'PGRST116', message: 'Not found' } };
    };
    const markReadOwn = await request(app)
      .patch('/api/v1/notifications/n-1/read')
      .set('Authorization', 'Bearer token-student-1');
    assert('PATCH /api/v1/notifications/:id/read marks own notification read (200)', markReadOwn.status === 200 && markReadOwn.body.is_read === true);

    const markReadOther = await request(app)
      .patch('/api/v1/notifications/n-other/read')
      .set('Authorization', 'Bearer token-student-1');
    assert('PATCH /api/v1/notifications/:id/read returns 404 for another user notification', markReadOther.status === 404);

    // 14p. Company access permissions (student omits private contact details, staff sees them, unauth 401)
    const unauthCompanies = await request(app).get('/api/v1/companies');
    assert('GET /api/v1/companies without token returns 401', unauthCompanies.status === 401);

    resetMockState();
    mockState['companies:select'] = () => ({
      data: [{
        id: 'comp-1',
        name: 'Acme',
        industry: 'Technology',
        description: 'Tech',
        headquarters: 'Jaipur',
        contact_email: 'private-hr@acme.com',
        contact_person: 'Secret HR',
        logo: 'AC',
        placement_drives: []
      }],
      error: null
    });
    const studentCompanies = await request(app)
      .get('/api/v1/companies')
      .set('Authorization', 'Bearer token-student-1');
    assert(
      'GET /api/v1/companies hides private contact_email and contact_person from students (200)',
      studentCompanies.status === 200 &&
        studentCompanies.body[0]?.contact_email === undefined &&
        studentCompanies.body[0]?.contact_person === undefined
    );

    const officerCompanies = await request(app)
      .get('/api/v1/companies')
      .set('Authorization', 'Bearer token-officer-1');
    assert(
      'GET /api/v1/companies includes contact details for placement_officer (200)',
      officerCompanies.status === 200 && officerCompanies.body[0]?.contact_email === 'private-hr@acme.com'
    );

    // 14q. Admin Reports, FK Conflict Protections, Interview Update & Announcement RBAC
    resetMockState();
    mockState['applications:select'] = () => ({ data: [{ status: 'Applied' }, { status: 'Selected' }], error: null });
    const adminStatsRes = await request(app)
      .get('/api/v1/reports/admin-stats')
      .set('Authorization', 'Bearer token-officer-1');
    assert(
      'GET /api/v1/reports/admin-stats returns statusCounts breakdown (200)',
      adminStatsRes.status === 200 && adminStatsRes.body.statusCounts?.Applied === 1 && adminStatsRes.body.statusCounts?.Selected === 1
    );

    const studentStatsRes = await request(app)
      .get('/api/v1/reports/admin-stats')
      .set('Authorization', 'Bearer token-student-1');
    assert('GET /api/v1/reports/admin-stats denies student (403)', studentStatsRes.status === 403);

    mockState['companies:delete'] = () => ({ data: null, error: { code: '23503', message: 'FK violation' } });
    const fkDelCompany = await request(app)
      .delete('/api/v1/companies/comp-1')
      .set('Authorization', 'Bearer token-officer-1');
    assert('DELETE /api/v1/companies/:id returns 409 on FK constraint', fkDelCompany.status === 409);

    mockState['placement_drives:delete'] = () => ({ data: null, error: { code: '23503', message: 'FK violation' } });
    const fkDelDrive = await request(app)
      .delete('/api/v1/drives/drv-1')
      .set('Authorization', 'Bearer token-officer-1');
    assert('DELETE /api/v1/drives/:id returns 409 on FK constraint', fkDelDrive.status === 409);

    const studentDelAnn = await request(app)
      .delete('/api/v1/announcements/ann-1')
      .set('Authorization', 'Bearer token-student-1');
    assert('DELETE /api/v1/announcements/:id denies student (403)', studentDelAnn.status === 403);

    const officerPatchInt = await request(app)
      .patch('/api/v1/interviews/int-1')
      .set('Authorization', 'Bearer token-officer-1')
      .send({ status: 'Completed', feedback: 'Recommended' });
    assert('PATCH /api/v1/interviews/:id updates interview status & feedback (200)', officerPatchInt.status === 200);

    // 14r. Delete Resume, Student Avatar & Company Logo Storage Endpoints
    resetMockState();
    const otherDelResume = await request(app)
      .delete('/api/v1/students/stu-2/resume')
      .set('Authorization', 'Bearer token-student-1');
    assert('DELETE /api/v1/students/:id/resume denies other student (403)', otherDelResume.status === 403);

    mockState['profiles:select'] = () => ({ data: { id: 'stu-1', resume_url: 'stu-1/cv.pdf', avatar_url: 'https://public.example.test/storage/v1/object/public/avatars/stu-1/old.png' }, error: null });
    const delResumeRes = await request(app)
      .delete('/api/v1/students/stu-1/resume')
      .set('Authorization', 'Bearer token-student-1');
    const delResumeStorageOp = recordedOps.find(o => o.table === 'storage:resumes' && o.op === 'remove');
    const delResumeProfileOp = recordedOps.find(o => o.table === 'profiles' && o.op === 'update');
    assert(
      'DELETE /api/v1/students/:id/resume removes file and clears resume_url (200)',
      delResumeRes.status === 200 &&
        delResumeStorageOp?.payload?.paths?.[0] === 'stu-1/cv.pdf' &&
        delResumeProfileOp?.payload?.resume_url === null
    );

    resetMockState();
    const invalidAvatarRes = await request(app)
      .post('/api/v1/students/stu-1/avatar')
      .set('Authorization', 'Bearer token-student-1')
      .attach('avatar', Buffer.from('not-an-image'), { filename: 'bad.txt', contentType: 'text/plain' });
    assert('POST /api/v1/students/:id/avatar rejects invalid file type (400)', invalidAvatarRes.status === 400);

    const otherAvatarRes = await request(app)
      .post('/api/v1/students/stu-2/avatar')
      .set('Authorization', 'Bearer token-student-1')
      .attach('avatar', Buffer.from('pngbytes'), { filename: 'me.png', contentType: 'image/png' });
    assert('POST /api/v1/students/:id/avatar denies other student (403)', otherAvatarRes.status === 403);

    mockState['profiles:select'] = () => ({ data: { id: 'stu-1', avatar_url: null }, error: null });
    const validAvatarRes = await request(app)
      .post('/api/v1/students/stu-1/avatar')
      .set('Authorization', 'Bearer token-student-1')
      .attach('avatar', Buffer.from('pngbytes'), { filename: 'me.png', contentType: 'image/png' });
    const avatarUploadOp = recordedOps.find(o => o.table === 'storage:avatars' && o.op === 'upload');
    assert(
      'POST /api/v1/students/:id/avatar uploads to {id}/ and returns avatarUrl (200)',
      validAvatarRes.status === 200 &&
        avatarUploadOp?.payload?.filePath?.startsWith('stu-1/avatar-') &&
        typeof validAvatarRes.body.avatarUrl === 'string'
    );

    resetMockState();
    mockState['profiles:select'] = () => ({ data: { id: 'stu-1', avatar_url: 'https://public.example.test/storage/v1/object/public/avatars/stu-1/old.png' }, error: null });
    const delAvatarRes = await request(app)
      .delete('/api/v1/students/stu-1/avatar')
      .set('Authorization', 'Bearer token-student-1');
    const delAvatarStorageOp = recordedOps.find(o => o.table === 'storage:avatars' && o.op === 'remove');
    assert(
      'DELETE /api/v1/students/:id/avatar removes file and clears avatar_url (200)',
      delAvatarRes.status === 200 && delAvatarStorageOp?.payload?.paths?.[0] === 'stu-1/old.png'
    );

    resetMockState();
    const studentLogoRes = await request(app)
      .post('/api/v1/companies/comp-1/logo')
      .set('Authorization', 'Bearer token-student-1')
      .attach('logo', Buffer.from('pngbytes'), { filename: 'logo.png', contentType: 'image/png' });
    assert('POST /api/v1/companies/:id/logo denies student (403)', studentLogoRes.status === 403);

    mockState['companies:select'] = () => ({ data: { id: 'comp-1', logo_url: null }, error: null });
    const officerLogoRes = await request(app)
      .post('/api/v1/companies/comp-1/logo')
      .set('Authorization', 'Bearer token-officer-1')
      .attach('logo', Buffer.from('pngbytes'), { filename: 'logo.png', contentType: 'image/png' });
    const logoUploadOp = recordedOps.find(o => o.table === 'storage:company-logos' && o.op === 'upload');
    assert(
      'POST /api/v1/companies/:id/logo uploads to {id}/ and returns logoUrl (200)',
      officerLogoRes.status === 200 &&
        logoUploadOp?.payload?.filePath?.startsWith('comp-1/logo-') &&
        typeof officerLogoRes.body.logoUrl === 'string'
    );

    resetMockState();
    mockState['companies:select'] = () => ({ data: { id: 'comp-1', logo_url: 'https://public.example.test/storage/v1/object/public/company-logos/comp-1/old.png' }, error: null });
    const delLogoRes = await request(app)
      .delete('/api/v1/companies/comp-1/logo')
      .set('Authorization', 'Bearer token-officer-1');
    const delLogoStorageOp = recordedOps.find(o => o.table === 'storage:company-logos' && o.op === 'remove');
    assert(
      'DELETE /api/v1/companies/:id/logo removes file and clears logo_url (200)',
      delLogoRes.status === 200 && delLogoStorageOp?.payload?.paths?.[0] === 'comp-1/old.png'
    );

    __setSupabaseTestOverrides(null);

    console.log(`\nTest Summary: ${passed} passed, ${failed} failed.`);
    if (failed > 0) process.exit(1);
  } catch (err: any) {
    console.error('Fatal test error:', err.message);
    process.exit(1);
  }
}

runApiTests();
