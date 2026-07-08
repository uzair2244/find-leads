import { Router } from 'express';
import { z } from 'zod';
import {
  getZones,
  getZoneById,
  createZone,
  updateZone,
  deleteZone,
  addLeadToZone,
  removeLeadFromZone,
  getZoneLeads,
} from '../controllers/zones';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

const createZoneSchema = z.object({
  name: z.string().optional(),
  bounds: z.object({
    south: z.number(),
    west: z.number(),
    north: z.number(),
    east: z.number(),
  }),
  category: z.string().optional(),
  searchText: z.string().optional(),
  results: z.array(z.any()).optional(),
});

const updateZoneSchema = z.object({
  name: z.string().optional(),
  status: z.enum(['active', 'archived']).optional(),
});

const addLeadSchema = z.object({
  leadId: z.string(),
});

router.use(authenticate);

router.get('/', getZones);
router.get('/:id', getZoneById);
router.post('/', validate(createZoneSchema), createZone);
router.put('/:id', validate(updateZoneSchema), updateZone);
router.delete('/:id', deleteZone);
router.post('/:id/leads', validate(addLeadSchema), addLeadToZone);
router.delete('/:id/leads/:leadId', removeLeadFromZone);
router.get('/:id/leads', getZoneLeads);

export default router;
