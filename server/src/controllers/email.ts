import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { Lead } from '../models/Lead';
import { generateEmail, sendEmail } from '../services/email';
import { createError } from '../middleware/error';

export const sendLeadEmail = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { leadId, subject: customSubject, body: customBody } = req.body;

    if (!leadId) {
      res.status(400).json({ message: 'leadId is required' });
      return;
    }

    const lead = await Lead.findOne({ _id: leadId, userId });

    if (!lead) {
      throw createError('Lead not found', 404);
    }

    if (!lead.email) {
      throw createError('Lead has no email address', 400);
    }

    // Generate email
    let subject: string;
    let body: string;

    if (customBody) {
      body = customBody;
      subject = customSubject || `Helping ${lead.name} grow online`;
    } else {
      const generated = await generateEmail({
        name: lead.name,
        category: lead.category,
        address: lead.address,
        phone: lead.phone,
        website: lead.website,
        email: lead.email,
      });
      subject = generated.subject;
      body = generated.body;
    }

    // Send email
    await sendEmail(lead.email, subject, body);

    // Save to lead history
    lead.emailHistory.push({
      sentAt: new Date(),
      subject,
      body,
      status: 'sent',
    });

    // Update lead status
    if (lead.status === 'new') {
      lead.status = 'contacted';
    }

    await lead.save();

    res.json({
      message: 'Email sent successfully',
      lead: {
        _id: lead._id,
        status: lead.status,
        emailHistory: lead.emailHistory,
      },
    });
  } catch (error: any) {
    if (error.message?.includes('Lead')) {
      res.status(404).json({ message: error.message });
      return;
    }
    if (error.message?.includes('email address')) {
      res.status(400).json({ message: error.message });
      return;
    }
    console.error('Email send error:', error);
    res.status(500).json({ message: 'Failed to send email' });
  }
};

export const generateEmailDraft = async (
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

    const generated = await generateEmail({
      name: lead.name,
      category: lead.category,
      address: lead.address,
      phone: lead.phone,
      website: lead.website,
      email: lead.email,
    });

    res.json({
      subject: generated.subject,
      body: generated.body,
    });
  } catch (error) {
    console.error('Email generation error:', error);
    res.status(500).json({ message: 'Failed to generate email' });
  }
};
