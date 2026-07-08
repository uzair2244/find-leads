import { Router, Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { searchORSPOI } from '../services/ors';
import { env } from '../config/env';

const router = Router();

const OVERPASS_API_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

// ORS POI search endpoint (primary)
router.post('/poi', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bounds, category, limit, filters } = req.body;

    if (!bounds) {
      res.status(400).json({ message: 'Bounds are required' });
      return;
    }

    // Try ORS POI first
    if (env.ORS_API_KEY) {
      try {
        const results = await searchORSPOI(bounds, category || 'all', limit || 500);

        // Server-side filtering
        let filtered = results;

        // Filter: must have a name
        filtered = filtered.filter((el) => el.tags?.name && el.tags.name.trim() !== '');

        // Filter: no website (core feature)
        if (filters?.noWebsite) {
          filtered = filtered.filter((el) => !el.tags?.website || el.tags.website.trim() === '');
        }

        // Filter: has phone
        if (filters?.hasPhone) {
          filtered = filtered.filter((el) => el.tags?.phone && el.tags.phone.trim() !== '');
        }

        // Filter: has address
        if (filters?.hasAddress) {
          filtered = filtered.filter((el) => el.tags?.['addr:street'] && el.tags['addr:street'].trim() !== '');
        }

        // Filter: email
        if (filters?.hasEmail) {
          filtered = filtered.filter((el) => {
            const email = el.tags?.email || el.tags?.['contact:email'];
            return email && email.trim() !== '';
          });
        }

        res.json({ elements: filtered, source: 'ors', total: filtered.length });
        return;
      } catch (error) {
        console.warn('ORS POI failed, falling back to Overpass:', error);
      }
    }

    // Fallback to Overpass
    const query = buildOverpassQuery(bounds, category);
    let overpassResults = await queryOverpass(query);

    // Server-side filtering
    overpassResults = overpassResults.filter((el) => el.tags?.name && el.tags.name.trim() !== '');

    if (filters?.noWebsite) {
      overpassResults = overpassResults.filter((el) => !el.tags?.website || el.tags.website.trim() === '');
    }

    if (filters?.hasPhone) {
      overpassResults = overpassResults.filter((el) => el.tags?.phone && el.tags.phone.trim() !== '');
    }

    if (filters?.hasAddress) {
      overpassResults = overpassResults.filter((el) => el.tags?.['addr:street'] && el.tags['addr:street'].trim() !== '');
    }

    if (filters?.hasEmail) {
      overpassResults = overpassResults.filter((el) => {
        const email = el.tags?.email || el.tags?.['contact:email'];
        return email && email.trim() !== '';
      });
    }

    res.json({ elements: overpassResults, source: 'overpass', total: overpassResults.length });
  } catch (error) {
    console.error('POI search error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Original Overpass query endpoint (kept as fallback)
router.post('/query', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { query } = req.body;

    if (!query) {
      res.status(400).json({ message: 'Query is required' });
      return;
    }

    const results = await queryOverpass(query);
    res.json({ elements: results });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
});

async function queryOverpass(query: string): Promise<any[]> {
  let lastError: Error | null = null;

  for (const url of OVERPASS_API_URLS) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);

      const response = await fetch(`${url}?data=${encodeURIComponent(query)}`, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'FindLead/1.0',
        },
      });

      clearTimeout(timeout);

      if (response.ok) {
        const data = await response.json() as { elements?: any[] };
        return data.elements || [];
      }
    } catch (error) {
      lastError = error as Error;
      console.warn(`Overpass API ${url} failed:`, error);
    }
  }

  throw new Error(`All Overpass API endpoints failed: ${lastError?.message}`);
}

function buildOverpassQuery(
  bounds: { south: number; west: number; north: number; east: number },
  category: string
): string {
  const categoryQueries: Record<string, string> = {
    restaurants: '["amenity"="restaurant"]["name"]',
    cafes: '["amenity"="cafe"]["name"]',
    bars: '["amenity"~"bar|pub"]["name"]',
    shops: '["shop"]["name"]',
    supermarkets: '["shop"="supermarket"]["name"]',
    pharmacies: '["amenity"="pharmacy"]["name"]',
    hospitals: '["amenity"="hospital"]["name"]',
    hotels: '["tourism"="hotel"]["name"]',
    banks: '["amenity"="bank"]["name"]',
    gyms: '["leisure"~"fitness_centre|sports_centre"]["name"]',
    beauty_salons: '["shop"="beauty"]["name"]',
    offices: '["office"]["name"]',
  };

  const categoryQuery = categoryQueries[category] || '["name"]';
  const bbox = `${bounds.south},${bounds.west},${bounds.north},${bounds.east}`;

  return `
    [out:json][timeout:30];
    (
      node${categoryQuery}(${bbox});
      way${categoryQuery}(${bbox});
    );
    out center body;
  `;
}

export default router;

// Export leads as CSV
router.post('/export', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { leads } = req.body;

    if (!leads || !Array.isArray(leads) || leads.length === 0) {
      res.status(400).json({ message: 'No leads to export' });
      return;
    }

    // Build CSV
    const headers = ['Name', 'Category', 'Address', 'Phone', 'Website', 'Email', 'Latitude', 'Longitude', 'OSM ID'];
    const rows = leads.map((lead: any) => [
      `"${(lead.name || '').replace(/"/g, '""')}"`,
      `"${(lead.category || '').replace(/"/g, '""')}"`,
      `"${(lead.address || '').replace(/"/g, '""')}"`,
      `"${(lead.phone || '').replace(/"/g, '""')}"`,
      `"${(lead.website || '').replace(/"/g, '""')}"`,
      `"${(lead.email || '').replace(/"/g, '""')}"`,
      lead.coordinates?.lat || '',
      lead.coordinates?.lng || '',
      `"${(lead.osmId || '').replace(/"/g, '""')}"`,
    ]);

    const csv = [headers.join(','), ...rows.map((r: any[]) => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="findlead-export-${Date.now()}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ message: 'Export failed' });
  }
});
