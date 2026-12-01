import { Router, Response, NextFunction } from 'express';
import path from 'path';
import multer from 'multer';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/auth.middleware';
import { getSupabaseAdminClient } from '../config/supabase';

const router = Router();

const ALLOWED_LOGO_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']);
const ALLOWED_LOGO_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.svg', '.webp']);

const logoUpload = multer({
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_LOGO_MIME_TYPES.has(file.mimetype) && ALLOWED_LOGO_EXTENSIONS.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPEG, SVG, and WebP images are allowed for company logos'));
    }
  }
});

function handleLogoUploadMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  logoUpload.single('logo')(req, res, (err: any) => {
    if (err) {
      res.status(400).json({ error: err.message || 'Invalid logo file' });
      return;
    }
    next();
  });
}

function sanitizeCompanyForRole(company: any, role?: string) {
  const isStaff = ['admin', 'placement_officer'].includes(role || '');
  if (isStaff) return company;
  const { contact_email: _email, contact_person: _person, ...publicFields } = company;
  return publicFields;
}

/**
 * GET /companies
 */
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { industry, search } = req.query;

  try {
    const db = req.supabase || getSupabaseAdminClient();
    let query = db
      .from('companies')
      .select('*, placement_drives(id, job_title, ctc, is_active)')
      .order('name', { ascending: true });

    if (industry && industry !== 'All') {
      query = query.eq('industry', industry as string);
    }
    if (search) {
      query = query.ilike('name', `%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    const sanitized = (data || []).map((c: any) => sanitizeCompanyForRole(c, req.user?.role));
    res.json(sanitized);
  } catch {
    res.status(500).json({ error: 'Failed to fetch companies' });
  }
});

/**
 * GET /companies/:id
 */
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const db = req.supabase || getSupabaseAdminClient();
    const { data: company, error } = await db
      .from('companies')
      .select('*, placement_drives(*, companies(*))')
      .eq('id', id)
      .single();

    if (error || !company) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }

    res.json(sanitizeCompanyForRole(company, req.user?.role));
  } catch {
    res.status(500).json({ error: 'Failed to retrieve company' });
  }
});

/**
 * POST /companies
 */
router.post('/', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const {
    name, industry, description, website, headquarters, location,
    contactEmail, contact_email, contactPerson, contact_person,
    logo, logoUrl, logo_url, isActive, is_active
  } = req.body;

  const resolvedEmail = (contactEmail || contact_email || '').trim();
  const resolvedPerson = (contactPerson || contact_person || '').trim();
  const resolvedDescription = (description || '').trim();
  const resolvedLogo = (logo || (name ? name.trim().slice(0, 2).toUpperCase() : '')).slice(0, 10);

  if (!name || !industry || !resolvedDescription || !resolvedEmail || !resolvedPerson || !resolvedLogo) {
    res.status(400).json({
      error: 'Company name, industry, description, contactEmail, and contactPerson are required'
    });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from('companies')
      .insert({
        name: name.trim(),
        industry: industry.trim(),
        description: resolvedDescription,
        website: website || null,
        headquarters: headquarters || location || null,
        contact_email: resolvedEmail,
        contact_person: resolvedPerson,
        logo: resolvedLogo,
        logo_url: logoUrl || logo_url || null,
        is_active: isActive !== undefined ? isActive : (is_active !== undefined ? is_active : true)
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        res.status(409).json({ error: 'A company with this name already exists' });
        return;
      }
      throw error;
    }
    res.status(201).json(data);
  } catch {
    res.status(500).json({ error: 'Failed to create company' });
  }
});

/**
 * PUT /companies/:id
 */
router.put('/:id', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const updatePayload: Record<string, any> = {};
  const fieldAliases: Record<string, string> = {
    name: 'name',
    industry: 'industry',
    description: 'description',
    website: 'website',
    headquarters: 'headquarters',
    location: 'headquarters',
    contactEmail: 'contact_email',
    contact_email: 'contact_email',
    contactPerson: 'contact_person',
    contact_person: 'contact_person',
    logo: 'logo',
    logoUrl: 'logo_url',
    logo_url: 'logo_url',
    isActive: 'is_active',
    is_active: 'is_active'
  };

  for (const [bodyKey, dbCol] of Object.entries(fieldAliases)) {
    if (req.body[bodyKey] !== undefined) {
      updatePayload[dbCol] = req.body[bodyKey];
    }
  }

  if (Object.keys(updatePayload).length === 0) {
    res.status(400).json({ error: 'No valid company fields provided for update' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from('companies')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        res.status(404).json({ error: 'Company not found' });
        return;
      }
      if (error.code === '23505') {
        res.status(409).json({ error: 'A company with this name already exists' });
        return;
      }
      throw error;
    }
    res.json(data);
  } catch {
    res.status(500).json({ error: 'Failed to update company' });
  }
});

/**
 * DELETE /companies/:id
 */
router.delete('/:id', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const admin = getSupabaseAdminClient();
    const { error } = await admin
      .from('companies')
      .delete()
      .eq('id', id);

    if (error) {
      if (error.code === '23503') {
        res.status(409).json({ error: 'Cannot delete company with existing placement drives' });
        return;
      }
      throw error;
    }
    res.json({ message: 'Company deleted successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to delete company' });
  }
});

/**
 * POST /companies/:id/logo
 */
router.post('/:id/logo', authenticateToken, requireRole(['admin', 'placement_officer']), handleLogoUploadMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);

  if (!req.file) {
    res.status(400).json({ error: 'No logo file uploaded' });
    return;
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data: existing, error: fetchErr } = await admin
      .from('companies')
      .select('id, logo_url')
      .eq('id', id)
      .single();

    if (fetchErr || !existing) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }

    const ext = path.extname(req.file.originalname || '').toLowerCase().replace('.', '') || 'png';
    const fileName = `${id}/logo-${Date.now()}.${ext}`;

    const { error: uploadErr } = await admin.storage
      .from('company-logos')
      .upload(fileName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: true
      });

    if (uploadErr) throw uploadErr;

    const { data: publicData } = admin.storage.from('company-logos').getPublicUrl(fileName);
    const logoUrl = publicData.publicUrl;

    const { error: updateErr } = await admin
      .from('companies')
      .update({ logo_url: logoUrl })
      .eq('id', id);

    if (updateErr) throw updateErr;

    const oldUrl = existing.logo_url || '';
    const marker = '/storage/v1/object/public/company-logos/';
    if (oldUrl.includes(marker)) {
      const oldPath = oldUrl.split(marker)[1];
      if (oldPath && oldPath !== fileName && oldPath.startsWith(`${id}/`)) {
        await admin.storage.from('company-logos').remove([oldPath]);
      }
    }

    res.json({ message: 'Company logo uploaded successfully', path: fileName, logoUrl });
  } catch {
    res.status(500).json({ error: 'Failed to upload company logo' });
  }
});

/**
 * DELETE /companies/:id/logo
 */
router.delete('/:id/logo', authenticateToken, requireRole(['admin', 'placement_officer']), async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id);

  try {
    const admin = getSupabaseAdminClient();
    const { data: existing, error: fetchErr } = await admin
      .from('companies')
      .select('id, logo_url')
      .eq('id', id)
      .single();

    if (fetchErr || !existing) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }

    const { error: updateErr } = await admin
      .from('companies')
      .update({ logo_url: null })
      .eq('id', id);

    if (updateErr) throw updateErr;

    const oldUrl = existing.logo_url || '';
    const marker = '/storage/v1/object/public/company-logos/';
    if (oldUrl.includes(marker)) {
      const oldPath = oldUrl.split(marker)[1];
      if (oldPath && oldPath.startsWith(`${id}/`)) {
        await admin.storage.from('company-logos').remove([oldPath]);
      }
    }

    res.json({ message: 'Company logo removed successfully' });
  } catch {
    res.status(500).json({ error: 'Failed to delete company logo' });
  }
});

export default router;
