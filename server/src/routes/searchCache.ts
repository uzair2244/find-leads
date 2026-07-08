import { Router } from 'express';
import { z } from 'zod';
import {
  getSearchCache,
  saveSearchCache,
  deleteSearchCache,
  getUserSearchCaches,
} from '../controllers/searchCache';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

const saveCacheSchema = z.object({
  bounds: z.object({
    south: z.number(),
    west: z.number(),
    north: z.number(),
    east: z.number(),
  }),
  category: z.string().optional(),
  searchText: z.string().optional(),
  results: z.array(z.any()),
});

router.use(authenticate);

router.get('/', getSearchCache);
router.get('/history', getUserSearchCaches);
router.post('/', validate(saveCacheSchema), saveSearchCache);
router.delete('/:id', deleteSearchCache);

export default router;
