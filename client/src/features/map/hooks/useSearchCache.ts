import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../../lib/api';
import { OverpassElement } from '../../../types';

interface SearchBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

interface CachedZoneData {
  zoneId: string;
  bounds: SearchBounds;
  allResults: OverpassElement[];
  categoryResults: Record<string, OverpassElement[]>;
  createdAt: string;
}

// Simple in-memory cache for zones
const zoneCache = new Map<string, CachedZoneData>();

const getZoneKey = (bounds: SearchBounds): string => {
  return `${bounds.south.toFixed(4)},${bounds.west.toFixed(4)},${bounds.north.toFixed(4)},${bounds.east.toFixed(4)}`;
};

export const useZoneData = () => {
  const [currentZone, setCurrentZone] = useState<CachedZoneData | null>(null);

  const loadZone = async (
    bounds: SearchBounds,
    category: string,
    searchText: string,
    fetchFn: (bounds: SearchBounds, category: string, searchText: string) => Promise<OverpassElement[]>
  ): Promise<OverpassElement[]> => {
    const zoneKey = getZoneKey(bounds);

    // Always fetch fresh data from API
    const results = await fetchFn(bounds, category, searchText);

    // Save to in-memory cache
    const zoneData: CachedZoneData = {
      zoneId: '',
      bounds,
      allResults: results,
      categoryResults: { [category]: results },
      createdAt: new Date().toISOString(),
    };
    zoneCache.set(zoneKey, zoneData);

    // Save to database
    try {
      const response = await api.post('/search-cache', {
        bounds,
        category: 'all',
        searchText: '',
        results,
      });
      zoneData.zoneId = response.data.cacheId;
    } catch (error) {
      console.error('Failed to save zone cache:', error);
    }

    setCurrentZone(zoneData);
    return results;
  };

  const clearZone = () => {
    setCurrentZone(null);
  };

  return {
    currentZone,
    loadZone,
    clearZone,
  };
};

export const useSearchCache = (
  bounds: SearchBounds | null,
  category: string,
  searchText: string
) => {
  return useQuery({
    queryKey: ['searchCache', bounds, category, searchText],
    queryFn: async () => {
      if (!bounds) return { cached: false, results: [] };

      const response = await api.get('/search-cache', {
        params: {
          south: bounds.south,
          west: bounds.west,
          north: bounds.north,
          east: bounds.east,
          category,
          searchText,
        },
      });
      return response.data;
    },
    enabled: !!bounds,
    staleTime: 5 * 60 * 1000,
  });
};

export const useSaveSearchCache = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      bounds: SearchBounds;
      category: string;
      searchText: string;
      results: any[];
    }) => {
      const response = await api.post('/search-cache', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['searchCache'] });
    },
    onError: (error: any) => {
      console.error('Failed to save search cache:', error);
    },
  });
};
