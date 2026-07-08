import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { Lead } from '../models/Lead';
import { discoverEmail } from '../services/emailDiscovery';
import { createError } from '../middleware/error';

export const discoverLeadEmail = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { leadId } = req.body;

    if (!leadId) {
      res.status(400).json({ message: 'leadId is required' });
      return;
    }

    const lead = await Lead.findOne({ _id: leadId, userId });

    if (!lead) {
      throw createError('Lead not found', 404);
    }

    if (lead.email) {
      res.json({ email: lead.email, source: 'existing', candidates: [] });
      return;
    }

    const discovered = await discoverEmail(
      lead.name,
      lead.category || 'business',
      lead.address,
      lead.website
    );

    if (discovered.length === 0) {
      res.json({ email: null, source: null, candidates: [] });
      return;
    }

    const firstEmail = discovered[0];

    lead.email = firstEmail.email;
    await lead.save();

    res.json({
      email: firstEmail.email,
      source: firstEmail.source,
      candidates: discovered.map((d) => ({ email: d.email, source: d.source })),
    });
  } catch (error: any) {
    if (error.message?.includes('Lead')) {
      res.status(404).json({ message: error.message });
      return;
    }
    console.error('Email discovery error:', error);
    res.status(500).json({ message: 'Failed to discover email' });
  }
};
