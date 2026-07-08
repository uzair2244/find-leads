import { env } from '../config/env';
import { OverpassElement } from '../types/overpass';

const ORS_BASE_URL = 'https://api.openrouteservice.org';

// ORS POI category IDs mapped to our app categories
const CATEGORY_MAP: Record<string, number[]> = {
  restaurants: [570], // restaurant
  cafes: [564], // café
  bars: [561, 569, 563], // bar, pub, biergarten
  shops: [420], // shops group
  supermarkets: [518], // supermarket
  pharmacies: [208], // pharmacy
  hospitals: [206], // hospital
  hotels: [108], // hotel
  banks: [192], // bank
  gyms: [288], // sports_centre
  beauty_salons: [391], // beauty
  offices: [365], // coworking_space
};

interface ORSPOIRequest {
  request: string;
  geometry: {
    bbox?: number[][];
    geojson: {
      type: string;
      coordinates: number[] | number[][];
    };
    buffer: number;
  };
  limit?: number;
  filters?: {
    category_ids?: number[];
  };
}

interface ORSPOIResponse {
  features: Array<{
    geometry: {
      coordinates: [number, number];
    };
    properties: {
      osm_id: number;
      osm_type: string;
      category_ids: number[];
      name?: string;
      address?: string;
      postcode?: string;
      website?: string;
      phone?: string;
      email?: string;
      opening_hours?: string;
      wheelchair?: string;
      [key: string]: any;
    };
  }>;
}

export const searchORSPOI = async (
  bounds: { south: number; west: number; north: number; east: number },
  category: string,
  limit: number = 100
): Promise<OverpassElement[]> => {
  if (!env.ORS_API_KEY) {
    throw new Error('ORS_API_KEY not configured');
  }

  const categoryIds = CATEGORY_MAP[category] || CATEGORY_MAP['all'];

  // Use bbox format: [[west, south], [east, north]]
  const bbox = [
    [bounds.west, bounds.south],
    [bounds.east, bounds.north],
  ];

  // Also create a point at center for the geojson
  const centerLon = (bounds.west + bounds.east) / 2;
  const centerLat = (bounds.south + bounds.north) / 2;

  const requestBody: ORSPOIRequest = {
    request: 'pois',
    geometry: {
      bbox,
      geojson: {
        type: 'Point',
        coordinates: [centerLon, centerLat],
      },
      buffer: 50,
    },
    limit,
  };

  if (categoryIds && categoryIds.length > 0) {
    requestBody.filters = { category_ids: categoryIds };
  }

  const response = await fetch(`${ORS_BASE_URL}/pois`, {
    method: 'POST',
    headers: {
      'Authorization': env.ORS_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`ORS API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json() as ORSPOIResponse;

  // Convert ORS response to OverpassElement format
  return data.features.map((feature) => {
    const props = feature.properties;
    const [lon, lat] = feature.geometry.coordinates;

    return {
      type: props.osm_type || 'node',
      id: props.osm_id,
      lat,
      lon,
      tags: {
        name: props.name || '',
        amenity: getCategoryName(props.category_ids?.[0]),
        'addr:street': props.address || '',
        'addr:postcode': props.postcode || '',
        phone: props.phone || '',
        website: props.website || '',
        email: props.email || '',
        opening_hours: props.opening_hours || '',
        wheelchair: props.wheelchair || '',
        ...Object.fromEntries(
          Object.entries(props).filter(
            ([key]) => !['osm_id', 'osm_type', 'category_ids', 'name', 'address', 'postcode', 'website', 'phone', 'email', 'opening_hours', 'wheelchair'].includes(key)
          )
        ),
      },
    };
  });
};

function getCategoryName(categoryId: number): string {
  const categoryNames: Record<number, string> = {
    570: 'restaurant',
    564: 'cafe',
    561: 'bar',
    569: 'pub',
    563: 'biergarten',
    420: 'shop',
    518: 'supermarket',
    208: 'pharmacy',
    206: 'hospital',
    108: 'hotel',
    192: 'bank',
    288: 'gym',
    391: 'beauty',
    365: 'office',
  };
  return categoryNames[categoryId] || 'business';
}
