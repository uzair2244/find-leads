import { useState, useCallback } from 'react';
import { searchPlaces, searchByText, searchPlace, NominatimResult } from '../../../lib/overpass';
import { OverpassElement } from '../../../types';

export interface SearchFilters {
  noWebsite?: boolean;
  hasPhone?: boolean;
  hasAddress?: boolean;
  hasEmail?: boolean;
}

export const useMapSearch = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchSource, setSearchSource] = useState<'ors' | 'overpass' | null>(null);

  const searchByCategory = useCallback(
    async (
      bounds: { south: number; west: number; north: number; east: number },
      category: string,
      filters?: SearchFilters
    ): Promise<OverpassElement[]> => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await searchPlaces(bounds, category, filters);
        setSearchSource(result.source as 'ors' | 'overpass');
        return result.elements;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed');
        return [];
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const searchByQuery = useCallback(
    async (
      bounds: { south: number; west: number; north: number; east: number },
      query: string
    ): Promise<OverpassElement[]> => {
      setIsLoading(true);
      setError(null);
      try {
        const elements = await searchByText(bounds, query);
        setSearchSource('overpass');
        return elements;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed');
        return [];
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const searchForPlace = useCallback(async (query: string): Promise<NominatimResult[]> => {
    setIsLoading(true);
    setError(null);
    try {
      const places = await searchPlace(query);
      return places;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Place search failed');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    searchSource,
    searchByCategory,
    searchByQuery,
    searchForPlace,
  };
};
