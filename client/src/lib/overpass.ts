import api from './api';
import { OverpassResponse, OverpassElement } from '../types';

const NOMINATIM_API_URL = 'https://nominatim.openstreetmap.org/search';

export interface NominatimResult {
  place_id: number;
  licence: string;
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  display_name: string;
  boundingbox: string[];
}

export const searchPlace = async (query: string): Promise<NominatimResult[]> => {
  const response = await fetch(
    `${NOMINATIM_API_URL}?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1`
  );

  if (!response.ok) {
    throw new Error('Failed to search place');
  }

  return response.json();
};

const CATEGORY_TAGS: Record<string, string> = {
  restaurant: '"amenity"="restaurant"',
  cafe: '"amenity"="cafe"',
  bar: '"amenity"="bar"',
  shop: '"shop"',
  supermarket: '"shop"="supermarket"',
  pharmacy: '"amenity"="pharmacy"',
  hospital: '"amenity"="hospital"',
  clinic: '"amenity"="clinic"',
  hotel: '"tourism"="hotel"',
  bank: '"amenity"="bank"',
  gym: '"leisure"="fitness_centre"',
  salon: '"shop"="beauty"',
  office: '"office"',
  all: '"name"',
};

const queryOverpass = async (query: string): Promise<OverpassResponse> => {
  const response = await api.post('/overpass/query', { query });
  return response.data;
};

// ORS POI search (primary)
export const searchORSPOI = async (
  bounds: {
    south: number;
    west: number;
    north: number;
    east: number;
  },
  category: string = 'all',
  limit: number = 500,
  filters?: { noWebsite?: boolean; hasPhone?: boolean; hasAddress?: boolean; hasEmail?: boolean }
): Promise<{ elements: OverpassElement[]; source: string; total: number }> => {
  try {
    const response = await api.post('/overpass/poi', {
      bounds,
      category,
      limit,
      filters,
    });
    return response.data;
  } catch (error) {
    console.warn('ORS POI search failed, will fallback to Overpass:', error);
    throw error;
  }
};

// Overpass search (fallback)
export const searchOverpass = async (
  bounds: {
    south: number;
    west: number;
    north: number;
    east: number;
  },
  category: string = 'all'
): Promise<OverpassElement[]> => {
  const tag = CATEGORY_TAGS[category] || CATEGORY_TAGS.all;

  const query = `
    [out:json][timeout:25];
    (
      node[${tag}](${bounds.south},${bounds.west},${bounds.north},${bounds.east});
      way[${tag}](${bounds.south},${bounds.west},${bounds.north},${bounds.east});
      relation[${tag}](${bounds.south},${bounds.west},${bounds.north},${bounds.east});
    );
    out body;
    >;
    out skel qt;
  `;

  const data = await queryOverpass(query);

  return data.elements.filter(
    (el) => el.type === 'node' || (el.tags && el.tags.name)
  );
};

// Combined search: ORS primary, Overpass fallback
export const searchPlaces = async (
  bounds: {
    south: number;
    west: number;
    north: number;
    east: number;
  },
  category: string = 'all',
  filters?: { noWebsite?: boolean; hasPhone?: boolean; hasAddress?: boolean; hasEmail?: boolean }
): Promise<{ elements: OverpassElement[]; source: string }> => {
  // Try ORS POI first
  try {
    const orsResult = await searchORSPOI(bounds, category, 500, filters);
    return orsResult;
  } catch (error) {
    console.warn('ORS POI failed, falling back to Overpass');
  }

  // Fallback to Overpass
  const elements = await searchOverpass(bounds, category);
  return { elements, source: 'overpass' };
};

export const searchByText = async (
  bounds: {
    south: number;
    west: number;
    north: number;
    east: number;
  },
  searchText: string
): Promise<OverpassElement[]> => {
  const query = `
    [out:json][timeout:25];
    (
      node["name"~"${searchText}",i](${bounds.south},${bounds.west},${bounds.north},${bounds.east});
      way["name"~"${searchText}",i](${bounds.south},${bounds.west},${bounds.north},${bounds.east});
      relation["name"~"${searchText}",i](${bounds.south},${bounds.west},${bounds.north},${bounds.east});
    );
    out body;
    >;
    out skel qt;
  `;

  const data = await queryOverpass(query);

  return data.elements.filter(
    (el) => el.type === 'node' || (el.tags && el.tags.name)
  );
};

export const getCategories = (): { value: string; label: string; icon: string }[] => {
  return [
    { value: 'all', label: 'All Places', icon: '📍' },
    { value: 'restaurant', label: 'Restaurants', icon: '🍽️' },
    { value: 'cafe', label: 'Cafes', icon: '☕' },
    { value: 'bar', label: 'Bars', icon: '🍺' },
    { value: 'shop', label: 'Shops', icon: '🛍️' },
    { value: 'supermarket', label: 'Supermarkets', icon: '🛒' },
    { value: 'pharmacy', label: 'Pharmacies', icon: '💊' },
    { value: 'hospital', label: 'Hospitals', icon: '🏥' },
    { value: 'hotel', label: 'Hotels', icon: '🏨' },
    { value: 'bank', label: 'Banks', icon: '🏦' },
    { value: 'gym', label: 'Gyms', icon: '💪' },
    { value: 'salon', label: 'Beauty Salons', icon: '💇' },
    { value: 'office', label: 'Offices', icon: '🏢' },
  ];
};
