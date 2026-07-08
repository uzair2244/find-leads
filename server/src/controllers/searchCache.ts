import { Response } from 'express';
import { SearchCache } from '../models/SearchCache';
import { AuthRequest } from '../middleware/auth';

export const getSearchCache = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { south, west, north, east, category, searchText } = req.query;

    if (!south || !west || !north || !east) {
      res.status(400).json({ message: 'Bounds are required' });
      return;
    }

    const cache = await SearchCache.findOne({
      userId,
      'bounds.south': parseFloat(south as string),
      'bounds.west': parseFloat(west as string),
      'bounds.north': parseFloat(north as string),
      'bounds.east': parseFloat(east as string),
      category: (category as string) || 'all',
      searchText: (searchText as string) || '',
    });

    if (cache) {
      res.json({ cached: true, results: cache.results, cacheId: cache._id });
    } else {
      res.json({ cached: false, results: [] });
    }
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};

export const saveSearchCache = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { bounds, category, searchText, results } = req.body;

    // Check if cache already exists for this area
    const existingCache = await SearchCache.findOne({
      userId,
      'bounds.south': bounds.south,
      'bounds.west': bounds.west,
      'bounds.north': bounds.north,
      'bounds.east': bounds.east,
      category: category || 'all',
      searchText: searchText || '',
    });

    if (existingCache) {
      // Update existing cache
      existingCache.results = results;
      existingCache.resultCount = results.length;
      await existingCache.save();
      res.json({ cached: true, cacheId: existingCache._id, message: 'Cache updated' });
    } else {
      // Create new cache
      const cache = await SearchCache.create({
        userId,
        bounds,
        category: category || 'all',
        searchText: searchText || '',
        results,
        resultCount: results.length,
      });
      res.json({ cached: true, cacheId: cache._id, message: 'Cache created' });
    }
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};

export const deleteSearchCache = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;

    await SearchCache.findOneAndDelete({ _id: id, userId });
    res.json({ message: 'Cache deleted' });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};

export const getUserSearchCaches = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const caches = await SearchCache.find({ userId })
      .sort({ updatedAt: -1 })
      .limit(50)
      .select('bounds category searchText resultCount createdAt updatedAt');

    res.json({ caches });
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'Internal server error' });
    }
  }
};
