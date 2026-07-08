import { Router } from 'express';
import { z } from 'zod';
import {
  getLeads,
  createLead,
  getLeadById,
  updateLead,
  deleteLead,
} from '../controllers/leads';
import { discoverLeadEmail } from '../controllers/emailDiscovery';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

const createLeadSchema = z.object({
  name: z.string().min(1, 'Business name is required'),
  category: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  email: z.string().optional(),
  coordinates: z.object({
    lat: z.number(),
    lng: z.number(),
  }),
  osmId: z.string().optional(),
  osmTags: z.record(z.string()).optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

const updateLeadSchema = z.object({
  name: z.string().min(1).optional(),
  category: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  email: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(['new', 'contacted', 'converted', 'rejected']).optional(),
  tags: z.array(z.string()).optional(),
});

router.use(authenticate);

router.get('/', getLeads);
router.post('/', validate(createLeadSchema), createLead);
router.get('/:id', getLeadById);
router.put('/:id', validate(updateLeadSchema), updateLead);
router.delete('/:id', deleteLead);
router.post('/discover-email', discoverLeadEmail);

export default router;
