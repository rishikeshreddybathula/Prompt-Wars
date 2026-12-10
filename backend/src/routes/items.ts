import { Router } from 'express';
import { z } from 'zod';
import { Item } from '../models/Item';
import { Claim } from '../models/Claim';
import { Match } from '../models/Match';
import { requireAuth, optionalAuth, AuthRequest } from '../middleware/auth';
import { uploadImage } from '../middleware/upload';
import { sanitizeItemForViewer } from '../utils/redaction';
import { runIntakeAgent, runMatchingAndNotificationAgents } from '../agents/workflow';

const router = Router();

const reportItemSchema = z.object({
  title: z.string().min(3).max(140),
  description: z.string().min(5).max(2000),
  category: z.string().min(2).max(60),
  location_name: z.string().min(2).max(140),
  latitude: z.coerce.number().min(-90).max(90).default(37.4275),
  longitude: z.coerce.number().min(-180).max(180).default(-122.1697),
  occurred_at: z.coerce.date(),
  distinguishing_details: z.string().max(1000).optional(),
  image_url: z.string().optional(),
});

async function handleCreateReport(
  req: AuthRequest,
  status: 'lost' | 'found'
) {
  const parsed = reportItemSchema.parse(req.body);
  const uploadedPath = req.file ? `/uploads/${req.file.filename}` : parsed.image_url || '';

  const { item, intakeNotes, potentialDuplicateId } = await runIntakeAgent({
    userId: req.user!.id,
    status,
    category: parsed.category.toLowerCase(),
    title: parsed.title,
    description: parsed.description,
    distinguishing_details: parsed.distinguishing_details,
    image_url: uploadedPath,
    location_name: parsed.location_name,
    latitude: parsed.latitude,
    longitude: parsed.longitude,
    occurred_at: parsed.occurred_at,
  });

  const matches = await runMatchingAndNotificationAgents(item);

  return {
    item: sanitizeItemForViewer(item, {
      viewerId: req.user!.id,
      viewerRole: req.user!.role,
    }),
    intake_notes: intakeNotes,
    potential_duplicate_id: potentialDuplicateId,
    matches_count: matches.length,
    top_matches: matches,
  };
}

router.post('/lost', requireAuth, uploadImage.single('image'), async (req: AuthRequest, res, next) => {
  try {
    const result = await handleCreateReport(req, 'lost');
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/found', requireAuth, uploadImage.single('image'), async (req: AuthRequest, res, next) => {
  try {
    const result = await handleCreateReport(req, 'found');
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const { status, category, q } = req.query;
    const filter: Record<string, unknown> = { is_public: true };

    if (status && typeof status === 'string' && ['lost', 'found', 'returned'].includes(status)) {
      filter.status = status;
    }
    if (category && typeof category === 'string' && category !== 'all') {
      filter.category = category.toLowerCase();
    }
    if (q && typeof q === 'string' && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { location_name: regex }, { category: regex }];
    }

    const items = await Item.find(filter).sort({ created_at: -1 }).limit(100);
    const sanitized = items.map((item) =>
      sanitizeItemForViewer(item, {
        viewerId: req.user?.id,
        viewerRole: req.user?.role,
      })
    );

    res.json({ items: sanitized });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }

    let isApprovedOwner = false;
    if (req.user && item.status === 'found') {
      const relatedMatches = await Match.find({ found_item_id: item._id }, { _id: 1 });
      const matchIds = relatedMatches.map((m) => m._id);
      if (matchIds.length > 0) {
        const approvedClaim = await Claim.findOne({
          match_id: { $in: matchIds },
          claimant_id: req.user.id,
          status: 'approved',
        });
        isApprovedOwner = Boolean(approvedClaim);
      }
    }

    res.json({
      item: sanitizeItemForViewer(item, {
        viewerId: req.user?.id,
        viewerRole: req.user?.role,
        isApprovedOwner,
      }),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
