export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Lead {
  _id: string;
  userId: string;
  name: string;
  category: string;
  address: string;
  phone: string;
  website: string;
  email: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  osmId: string;
  osmTags: Record<string, string>;
  notes: string;
  status: 'new' | 'contacted' | 'converted' | 'rejected';
  tags: string[];
  emailHistory: EmailHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface EmailHistoryEntry {
  sentAt: string;
  subject: string;
  body: string;
  status: 'sent' | 'failed';
  error?: string;
}

export interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  tags?: Record<string, string>;
  bounds?: {
    minlat: number;
    minlon: number;
    maxlat: number;
    maxlon: number;
  };
}

export interface OverpassResponse {
  elements: OverpassElement[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface LeadsResponse {
  leads: Lead[];
  pagination: Pagination;
}
