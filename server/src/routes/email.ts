import { Router } from 'express';
import { z } from 'zod';
import { sendLeadEmail, generateEmailDraft } from '../controllers/email';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

const sendEmailSchema = z.object({
  leadId: z.string().min(1, 'leadId is required'),
  subject: z.string().optional(),
  body: z.string().optional(),
});

const generateDraftSchema = z.object({
  leadId: z.string().min(1, 'leadId is required'),
});

router.use(authenticate);

router.post('/send', validate(sendEmailSchema), sendLeadEmail);
router.post('/generate-draft', validate(generateDraftSchema), generateEmailDraft);

export default router;
