import { Router, Response } from 'express';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/auth.middleware';
import { getSupabaseAdminClient } from '../config/supabase';

const router = Router();

/**
 * GET /reports/admin-stats
 */
router.get('/reports/admin-stats', authenticateToken, requireRole(['admin', 'placement_officer']), async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const admin = getSupabaseAdminClient();

    const [
      { count: totalStudents },
      { count: placedStudents },
      { count: totalCompanies },
      { count: activeCompanies },
      { count: totalDrives },
      { count: activeDrives },
      { count: totalApplications },
      { count: totalOffers },
      { data: appStatuses }
    ] = await Promise.all([
      admin.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
      admin.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student').eq('placement_status', 'placed'),
      admin.from('companies').select('*', { count: 'exact', head: true }),
      admin.from('companies').select('*', { count: 'exact', head: true }).eq('is_active', true),
      admin.from('placement_drives').select('*', { count: 'exact', head: true }),
      admin.from('placement_drives').select('*', { count: 'exact', head: true }).eq('is_active', true),
      admin.from('applications').select('*', { count: 'exact', head: true }),
      admin.from('applications').select('*', { count: 'exact', head: true }).eq('status', 'Selected'),
      admin.from('applications').select('status')
    ]);

    const statusCounts: Record<string, number> = {};
    for (const row of appStatuses || []) {
      const s = row.status || 'Applied';
      statusCounts[s] = (statusCounts[s] || 0) + 1;
    }

    const placementRate = (totalStudents || 0) > 0
      ? Math.round(((placedStudents || 0) / (totalStudents || 1)) * 100)
      : 0;

    res.json({
      totalStudents: totalStudents || 0,
      placedStudents: placedStudents || 0,
      placementRate,
      totalCompanies: totalCompanies || 0,
      activeCompanies: activeCompanies ?? totalCompanies ?? 0,
      totalDrives: totalDrives || 0,
      activeDrives: activeDrives ?? totalDrives ?? 0,
      totalApplications: totalApplications || 0,
      totalOffers: totalOffers || 0,
      statusCounts
    });
  } catch {
    res.status(500).json({ error: 'Failed to fetch admin stats' });
  }
});

/**
 * GET /reports/department-placements
 */
router.get('/reports/department-placements', authenticateToken, requireRole(['admin', 'placement_officer']), async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const admin = getSupabaseAdminClient();
    const { data: students, error } = await admin
      .from('profiles')
      .select('department, placement_status')
      .eq('role', 'student');

    if (error) throw error;

    const deptMap: Record<string, { total: number; placed: number }> = {};
    for (const s of students || []) {
      const dept = s.department || 'Other';
      if (!deptMap[dept]) deptMap[dept] = { total: 0, placed: 0 };
      deptMap[dept].total++;
      if (s.placement_status === 'placed') deptMap[dept].placed++;
    }

    const result = Object.entries(deptMap).map(([dept, data]) => ({
      department: dept,
      total: data.total,
      placed: data.placed,
      percentage: data.total > 0 ? Math.round((data.placed / data.total) * 100) : 0
    }));

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to calculate department placements', details: err.message });
  }
});

/**
 * GET /reports/monthly-trends
 */
router.get('/reports/monthly-trends', authenticateToken, requireRole(['admin', 'placement_officer']), async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const admin = getSupabaseAdminClient();
    const { data: apps, error } = await admin
      .from('applications')
      .select('applied_date, status')
      .order('applied_date', { ascending: true });

    if (error) throw error;

    const monthMap: Record<string, { applications: number; offers: number }> = {};
    for (const app of apps || []) {
      const date = new Date(app.applied_date);
      const monthKey = date.toLocaleString('default', { month: 'short', year: '2-digit' });
      if (!monthMap[monthKey]) monthMap[monthKey] = { applications: 0, offers: 0 };
      monthMap[monthKey].applications++;
      if (app.status === 'Selected') monthMap[monthKey].offers++;
    }

    const result = Object.entries(monthMap).map(([month, data]) => ({
      month,
      applications: data.applications,
      offers: data.offers
    }));

    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to fetch monthly trends' });
  }
});

/**
 * GET /reports/company-placements
 */
router.get('/reports/company-placements', authenticateToken, requireRole(['admin', 'placement_officer']), async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const admin = getSupabaseAdminClient();
    const { data: companies, error } = await admin
      .from('companies')
      .select('id, name, logo_url, placement_drives(applications(status))');

    if (error) throw error;

    const result = (companies || []).map((c: any) => {
      let hires = 0;
      for (const d of c.placement_drives || []) {
        for (const a of d.applications || []) {
          if (a.status === 'Selected') hires++;
        }
      }
      return {
        id: c.id,
        name: c.name,
        logoUrl: c.logo_url,
        hires
      };
    }).sort((a: any, b: any) => b.hires - a.hires);

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch company placements', details: err.message });
  }
});

/**
 * GET /settings
 */
router.get('/settings', authenticateToken, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from('portal_settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    res.json(data || {});
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch portal settings', details: err.message });
  }
});

/**
 * PUT /settings
 */
router.put('/settings', authenticateToken, requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const admin = getSupabaseAdminClient();
    const updatePayload: Record<string, any> = {};

    const fieldAliases: Record<string, string> = {
      universityName: 'university_name',
      university_name: 'university_name',
      location: 'location',
      website: 'website',
      placementEmail: 'placement_email',
      placement_email: 'placement_email',
      academicYear: 'academic_year',
      academic_year: 'academic_year',
      minCgpa: 'min_cgpa',
      min_cgpa: 'min_cgpa',
      minCgpaDefault: 'min_cgpa',
      maxBacklogs: 'max_backlogs',
      max_backlogs: 'max_backlogs',
      maxBacklogsDefault: 'max_backlogs',
      placementSeasonStart: 'placement_season_start',
      placement_season_start: 'placement_season_start',
      placementSeasonEnd: 'placement_season_end',
      placement_season_end: 'placement_season_end',
      allowMultipleOffers: 'allow_multiple_offers',
      allow_multiple_offers: 'allow_multiple_offers',
      sendEmailOnApplication: 'send_email_on_application',
      send_email_on_application: 'send_email_on_application',
      sendEmailOnShortlist: 'send_email_on_shortlist',
      send_email_on_shortlist: 'send_email_on_shortlist',
      sendEmailOnInterview: 'send_email_on_interview',
      send_email_on_interview: 'send_email_on_interview',
      sendSmsReminders: 'send_sms_reminders',
      send_sms_reminders: 'send_sms_reminders',
      dailyDigest: 'daily_digest',
      daily_digest: 'daily_digest'
    };

    for (const [bodyKey, dbCol] of Object.entries(fieldAliases)) {
      if (req.body[bodyKey] !== undefined) {
        updatePayload[dbCol] = req.body[bodyKey];
      }
    }

    if (Object.keys(updatePayload).length === 0) {
      res.status(400).json({ error: 'No valid settings fields provided' });
      return;
    }

    const { data: existing } = await admin.from('portal_settings').select('id').eq('id', 1).maybeSingle();

    let result;
    if (existing) {
      const { data, error } = await admin
        .from('portal_settings')
        .update(updatePayload)
        .eq('id', 1)
        .select()
        .single();
      if (error) throw error;
      result = data;
    } else {
      const { data, error } = await admin
        .from('portal_settings')
        .insert({ id: 1, ...updatePayload })
        .select()
        .single();
      if (error) throw error;
      result = data;
    }

    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to update portal settings' });
  }
});

export default router;
