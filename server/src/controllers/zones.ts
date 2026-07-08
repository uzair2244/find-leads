import { Response } from 'express';
import { Zone } from '../models/Zone';
import { Lead } from '../models/Lead';
import { AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/error';

export const getZones = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { status, page = '1', limit = '20' } = req.query;

    const query: any = { userId };

    if (status && status !== 'all') {
      query.status = status;
    }

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const total = await Zone.countDocuments(query);

    const zones = await Zone.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit as string))
      .select('-results');

    res.json({
      zones,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};

export const getZoneById = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;

    const zone = await Zone.findOne({ _id: id, userId }).populate('leadIds');

    if (!zone) {
      throw createError('Zone not found', 404);
    }

    res.json({ zone });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};

export const createZone = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { name, bounds, category, searchText, results } = req.body;

    const zone = await Zone.create({
      userId,
      name: name || '',
      bounds,
      category: category || 'all',
      searchText: searchText || '',
      results: results || [],
      resultCount: (results || []).length,
    });

    res.status(201).json({ zone });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};

export const updateZone = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;
    const updates = req.body;

    const zone = await Zone.findOneAndUpdate(
      { _id: id, userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!zone) {
      throw createError('Zone not found', 404);
    }

    res.json({ zone });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};

export const deleteZone = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;

    const zone = await Zone.findOneAndDelete({ _id: id, userId });

    if (!zone) {
      throw createError('Zone not found', 404);
    }

    res.json({ message: 'Zone deleted successfully' });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};

export const addLeadToZone = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;
    const { leadId } = req.body;

    const zone = await Zone.findOne({ _id: id, userId });

    if (!zone) {
      throw createError('Zone not found', 404);
    }

    if (!zone.leadIds.includes(leadId)) {
      zone.leadIds.push(leadId);
      await zone.save();
    }

    res.json({ zone });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};

export const removeLeadFromZone = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { id, leadId } = req.params;

    const zone = await Zone.findOne({ _id: id, userId });

    if (!zone) {
      throw createError('Zone not found', 404);
    }

    zone.leadIds = zone.leadIds.filter(
      (lid) => lid.toString() !== leadId
    );
    await zone.save();

    res.json({ zone });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};

export const getZoneLeads = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;

    const zone = await Zone.findOne({ _id: id, userId });

    if (!zone) {
      throw createError('Zone not found', 404);
    }

    const leads = await Lead.find({
      _id: { $in: zone.leadIds },
      userId,
    });

    res.json({ leads });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};
