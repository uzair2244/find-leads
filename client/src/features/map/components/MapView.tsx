import { useState, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import MapLibreMap, { MapBounds } from './MapLibreMap';
import { BusinessDetailModal } from './BusinessDetailModal';
import { useMapSearch, SearchFilters } from '../hooks/useMapSearch';
import { useZoneData } from '../hooks/useSearchCache';
import { useCreateLead } from '../../leads/hooks/useLeads';
import { useCreateZone, useAddLeadToZone, useZones } from '../hooks/useZones';
import { useSendEmail, useGenerateEmailDraft, useDiscoverEmail } from '../../leads/hooks/useEmail';
import { OverpassElement } from '../../../types';
import { Button } from '../../../shared/ui/Button';
import { getCategories, NominatimResult } from '../../../lib/overpass';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import api from '../../../lib/api';
import toast from 'react-hot-toast';

interface MapViewProps {
  savedOsIds: Set<string>;
  savedLeadMap: Record<string, string>;
  emailedOsIds: Set<string>;
}

export const MapView = ({ savedOsIds, savedLeadMap, emailedOsIds }: MapViewProps) => {
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<NominatimResult[]>([]);
  const [showPlaceResults, setShowPlaceResults] = useState(false);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [mapCenter, setMapCenter] = useState<[number, number]>([74.3587, 31.5204]);
  const [mapZoom, setMapZoom] = useState(12);
  const [selectedBusiness, setSelectedBusiness] = useState<OverpassElement | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isDrawingZone, setIsDrawingZone] = useState(false);
  const [zoneBounds, setZoneBounds] = useState<MapBounds | null>(null);
  const [displayResults, setDisplayResults] = useState<OverpassElement[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchSource, setSearchSource] = useState<'cache' | 'api' | 'ors' | 'overpass' | null>(null);
  const [currentZoneId, setCurrentZoneId] = useState<string | null>(null);
  const [showZoneHistory, setShowZoneHistory] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [filters, setFilters] = useState<SearchFilters>({
    noWebsite: true,
    hasPhone: false,
    hasAddress: false,
    hasEmail: false,
  });

  const debouncedPlaceQuery = useDebounce(placeQuery, 400);
  const { searchByCategory, searchByQuery, searchForPlace, searchSource: apiSearchSource } = useMapSearch();
  const { loadZone } = useZoneData();
  const createLead = useCreateLead();
  const createZone = useCreateZone();
  const addLeadToZone = useAddLeadToZone();
  const { data: zoneHistory } = useZones();
  const sendEmail = useSendEmail();
  const generateDraft = useGenerateEmailDraft();
  const discoverEmail = useDiscoverEmail();
  const [discoveredEmail, setDiscoveredEmail] = useState<string | null>(null);
  const [discoveredSource, setDiscoveredSource] = useState<string | null>(null);
  const categories = getCategories();

  const selectedLeadId = selectedBusiness
    ? savedLeadMap[`${selectedBusiness.type}/${selectedBusiness.id}`]
    : null;

  // Reset discovered email when selection changes
  useEffect(() => {
    setDiscoveredEmail(null);
    setDiscoveredSource(null);
  }, [selectedBusiness?.id, selectedBusiness?.type]);

  // Place search
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (debouncedPlaceQuery.length < 2) {
        setPlaceResults([]);
        setShowPlaceResults(false);
        return;
      }
      setIsSearchingPlaces(true);
      try {
        const places = await searchForPlace(debouncedPlaceQuery);
        setPlaceResults(places);
        setShowPlaceResults(places.length > 0);
      } catch {
        setPlaceResults([]);
      } finally {
        setIsSearchingPlaces(false);
      }
    };
    fetchSuggestions();
  }, [debouncedPlaceQuery, searchForPlace]);

  const handleSelectPlace = (place: NominatimResult) => {
    const lat = parseFloat(place.lat);
    const lng = parseFloat(place.lon);
    setMapCenter([lng, lat]); // MapLibre expects [lng, lat]
    setMapZoom(15);
    setPlaceQuery(place.display_name.split(',')[0]);
    setShowPlaceResults(false);
    setPlaceResults([]);
    setIsDrawingZone(false);
  };

  const performSearch = useCallback(
    async (bounds: MapBounds, category: string, text: string, searchFilters?: SearchFilters) => {
      setIsSearching(true);
      setSearchSource(null);

      try {
        const results = await loadZone(
          bounds,
          category,
          text,
          async (b, cat, text) => {
            if (text) {
              return searchByQuery(b, text);
            }
            return searchByCategory(b, cat, searchFilters || filters);
          }
        );

        const source = apiSearchSource || 'api';
        setSearchSource(source as any);
        setDisplayResults(results);
        setHasSearched(true);
      } catch (error) {
        console.error('Search failed:', error);
        setDisplayResults([]);
      } finally {
        setIsSearching(false);
      }
    },
    [loadZone, searchByCategory, searchByQuery, apiSearchSource, filters]
  );

  const handleZoneDrawn = useCallback(
    (bounds: MapBounds) => {
      setZoneBounds(bounds);
      setIsDrawingZone(false);

      createZone.mutate(
        {
          name: `Zone ${new Date().toLocaleString()}`,
          bounds,
          category: selectedCategory,
          searchText: searchText,
        },
        {
          onSuccess: (zone) => {
            setCurrentZoneId(zone._id);
            toast.success('Zone saved');
          },
          onError: () => {
            toast.error('Failed to save zone');
          },
        }
      );

      performSearch(bounds, selectedCategory, searchText);
    },
    [selectedCategory, searchText, performSearch, createZone]
  );

  const handleClearZone = () => {
    setZoneBounds(null);
    setSelectedBusiness(null);
    setDisplayResults([]);
    setHasSearched(false);
    setSearchSource(null);
    setCurrentZoneId(null);
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    if (zoneBounds && displayResults.length > 0) {
      setHasSearched(true);
    }
  };

  const handleTextSearch = () => {
    if (zoneBounds) {
      performSearch(zoneBounds, selectedCategory, searchText);
    }
  };

  const handleFilterChange = (key: keyof SearchFilters, value: boolean) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    if (zoneBounds) {
      performSearch(zoneBounds, selectedCategory, searchText, newFilters);
    }
  };

  const handleExportCSV = async () => {
    if (filteredResults.length === 0) {
      toast.error('No results to export');
      return;
    }

    setIsExporting(true);
    try {
      const leadsToExport = filteredResults.map((el) => ({
        name: el.tags?.name || 'Unknown',
        category: el.tags?.amenity || el.tags?.shop || '',
        address: [el.tags?.['addr:housenumber'], el.tags?.['addr:street'], el.tags?.['addr:city'], el.tags?.['addr:state']].filter(Boolean).join(', '),
        phone: el.tags?.phone || el.tags?.['contact:phone'] || '',
        website: el.tags?.website || el.tags?.['contact:website'] || '',
        email: el.tags?.email || el.tags?.['contact:email'] || '',
        coordinates: {
          lat: el.lat || el.bounds?.minlat || 0,
          lng: el.lon || el.bounds?.minlon || 0,
        },
        osmId: `${el.type}/${el.id}`,
      }));

      const response = await api.post('/overpass/export', { leads: leadsToExport }, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `findlead-export-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`Exported ${filteredResults.length} businesses`);
    } catch (error) {
      toast.error('Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveLead = (element: OverpassElement) => {
    if (!element.tags) return;
    const lat = element.lat || element.bounds?.minlat || 0;
    const lng = element.lon || element.bounds?.minlon || 0;

    createLead.mutate(
      {
        name: element.tags.name || 'Unknown Business',
        category: element.tags.amenity || element.tags.shop || '',
        address: [element.tags['addr:housenumber'], element.tags['addr:street'], element.tags['addr:city'], element.tags['addr:state']].filter(Boolean).join(', '),
        phone: element.tags.phone || element.tags['contact:phone'] || '',
        website: element.tags.website || element.tags['contact:website'] || '',
        email: element.tags.email || element.tags['contact:email'] || '',
        coordinates: { lat, lng },
        osmId: `${element.type}/${element.id}`,
        osmTags: element.tags || {},
      },
      {
        onSuccess: (data) => {
          if (currentZoneId && data.lead?._id) {
            addLeadToZone.mutate({
              zoneId: currentZoneId,
              leadId: data.lead._id,
            });
          }
        },
      }
    );
  };

  const filteredResults = useMemo(() => {
    let filtered = displayResults;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter((el) => {
        const tags = el.tags || {};
        return tags.amenity === selectedCategory || tags.shop === selectedCategory || tags.office === selectedCategory;
      });
    }

    if (searchText) {
      const lowerSearch = searchText.toLowerCase();
      filtered = filtered.filter((el) => {
        const name = (el.tags?.name || '').toLowerCase();
        return name.includes(lowerSearch);
      });
    }

    return filtered;
  }, [displayResults, selectedCategory, searchText]);

  const mapMarkers = useMemo(() => {
    return filteredResults
      .filter((el) => (el.lat || el.bounds?.minlat) && (el.lon || el.bounds?.minlon))
      .map((el) => {
        const lat = el.lat || el.bounds?.minlat!;
        const lng = el.lon || el.bounds?.minlon!;
        const isSaved = savedOsIds.has(`${el.type}/${el.id}`);
        const tags = el.tags || {};
        const hasWebsite = !!tags.website && tags.website.trim() !== '';

        const popupHtml = `
          <div style="min-width:180px;padding:4px">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
              <h3 style="font-weight:600;color:#111827;margin:0;font-size:14px">${tags.name || 'Unknown'}</h3>
              ${!hasWebsite ? '<span style="font-size:10px;background:#FEF3C7;color:#92400E;padding:1px 6px;border-radius:4px;font-weight:600">NO SITE</span>' : ''}
            </div>
            <p style="font-size:12px;color:#6366f1;text-transform:capitalize;margin:0">${tags.amenity || tags.shop || 'Business'}</p>
            ${tags.phone ? `<p style="font-size:11px;color:#6b7280;margin:4px 0 0">📞 ${tags.phone}</p>` : ''}
            ${tags['addr:street'] ? `<p style="font-size:11px;color:#6b7280;margin:2px 0 0">📍 ${[tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ')}</p>` : ''}
          </div>
        `;

        return {
          id: `${el.type}-${el.id}`,
          lat,
          lng,
          color: isSaved ? '#22C55E' : '#EF4444',
          popup: popupHtml,
        };
      });
  }, [filteredResults, savedOsIds]);

  const handleMarkerClick = useCallback(
    (id: string) => {
      const el = filteredResults.find((e) => `${e.type}-${e.id}` === id);
      if (el) setSelectedBusiness(el);
    },
    [filteredResults]
  );

  const noWebsiteCount = filteredResults.filter((el) => !el.tags?.website).length;
  const withPhoneCount = filteredResults.filter((el) => el.tags?.phone).length;

  return (
    <div className="flex h-[calc(100vh-64px)]">
      {/* Sidebar */}
      <div className="w-[380px] bg-white border-r border-gray-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-indigo-500 to-purple-600">
          <h2 className="text-lg font-bold text-white">Find Leads</h2>
          <p className="text-xs text-indigo-100 mt-0.5">Draw a zone to discover businesses</p>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Place Search */}
          <div className="p-4 border-b border-gray-100">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Location</label>
            <div className="relative">
              <input
                type="text"
                value={placeQuery}
                onChange={(e) => { setPlaceQuery(e.target.value); if (e.target.value.length < 2) setShowPlaceResults(false); }}
                onFocus={() => placeResults.length > 0 && setShowPlaceResults(true)}
                placeholder="Search city or place..."
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              />
              {isSearchingPlaces && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {placeQuery && !isSearchingPlaces && (
                <button onClick={() => { setPlaceQuery(''); setPlaceResults([]); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              )}
              <AnimatePresence>
                {showPlaceResults && placeResults.length > 0 && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {placeResults.map((place) => (
                      <button key={place.place_id} onClick={() => handleSelectPlace(place)} className="w-full text-left px-3 py-2.5 hover:bg-gray-50 border-b border-gray-50 last:border-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{place.display_name.split(',')[0]}</p>
                        <p className="text-xs text-gray-500 truncate">{place.display_name}</p>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {['Lahore', 'New York', 'London', 'Mumbai', 'Tokyo'].map((city) => (
                <button key={city} onClick={() => setPlaceQuery(city)} className="text-[11px] px-2 py-1 bg-gray-100 text-gray-600 rounded-full hover:bg-gray-200 transition-colors">{city}</button>
              ))}
            </div>
          </div>

          {/* Zone Controls */}
          <div className="p-4 border-b border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Search Zone</label>
              <div className="flex gap-2">
                {zoneHistory?.zones?.length > 0 && (
                  <button onClick={() => setShowZoneHistory(!showZoneHistory)} className="text-[11px] text-indigo-600 hover:text-indigo-700 font-medium">
                    {showZoneHistory ? 'Hide' : 'History'}
                  </button>
                )}
                {zoneBounds && (
                  <button onClick={handleClearZone} className="text-[11px] text-red-500 hover:text-red-600 font-medium">Clear</button>
                )}
              </div>
            </div>

            {zoneBounds ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-green-800">Zone Active</p>
                    {currentZoneId && <p className="text-[11px] text-green-600">Saved to database</p>}
                  </div>
                </div>
              </div>
            ) : (
              <Button
                variant={isDrawingZone ? 'danger' : 'secondary'}
                onClick={() => setIsDrawingZone(!isDrawingZone)}
                className="w-full"
              >
                {isDrawingZone ? (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    Cancel Drawing
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" /></svg>
                    Draw Zone on Map
                  </span>
                )}
              </Button>
            )}

            {/* Zone History */}
            <AnimatePresence>
              {showZoneHistory && zoneHistory?.zones && zoneHistory.zones.length > 0 && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-3 overflow-hidden">
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {zoneHistory.zones.map((zone: any) => (
                      <div
                        key={zone._id}
                        className={`p-2 rounded-lg cursor-pointer text-xs transition-colors ${
                          currentZoneId === zone._id ? 'bg-indigo-50 border border-indigo-200' : 'bg-gray-50 hover:bg-gray-100'
                        }`}
                        onClick={() => {
                          const bounds = {
                            south: zone.bounds.south,
                            west: zone.bounds.west,
                            north: zone.bounds.north,
                            east: zone.bounds.east,
                          };
                          setZoneBounds(bounds);
                          setMapCenter([(zone.bounds.west + zone.bounds.east) / 2, (zone.bounds.south + zone.bounds.north) / 2]);
                          setMapZoom(14);
                          setCurrentZoneId(zone._id);
                          performSearch(bounds, zone.category || 'all', zone.searchText || '');
                          setShowZoneHistory(false);
                        }}
                      >
                        <p className="font-medium text-gray-700 truncate">{zone.name || 'Unnamed Zone'}</p>
                        <p className="text-gray-500">{zone.resultCount || 0} results</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Lead Generation Filters */}
          <div className="p-4 border-b border-gray-100 bg-amber-50/50">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 block flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Lead Filters
            </label>
            <div className="space-y-2">
              <label className="flex items-center gap-3 p-2.5 rounded-lg bg-white cursor-pointer hover:bg-gray-50 transition-colors border border-gray-100">
                <input
                  type="checkbox"
                  checked={filters.noWebsite || false}
                  onChange={(e) => handleFilterChange('noWebsite', e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 border-gray-300"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-700">No Website</p>
                  <p className="text-[11px] text-gray-500">Find businesses to pitch</p>
                </div>
                <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">KEY</span>
              </label>
              <label className="flex items-center gap-3 p-2.5 rounded-lg bg-white cursor-pointer hover:bg-gray-50 transition-colors border border-gray-100">
                <input
                  type="checkbox"
                  checked={filters.hasPhone || false}
                  onChange={(e) => handleFilterChange('hasPhone', e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 border-gray-300"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-700">Has Phone</p>
                  <p className="text-[11px] text-gray-500">With phone numbers</p>
                </div>
              </label>
              <label className="flex items-center gap-3 p-2.5 rounded-lg bg-white cursor-pointer hover:bg-gray-50 transition-colors border border-gray-100">
                <input
                  type="checkbox"
                  checked={filters.hasAddress || false}
                  onChange={(e) => handleFilterChange('hasAddress', e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 border-gray-300"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-700">Has Address</p>
                  <p className="text-[11px] text-gray-500">With street address</p>
                </div>
              </label>
              <label className="flex items-center gap-3 p-2.5 rounded-lg bg-white cursor-pointer hover:bg-gray-50 transition-colors border border-gray-100">
                <input
                  type="checkbox"
                  checked={filters.hasEmail || false}
                  onChange={(e) => handleFilterChange('hasEmail', e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 border-gray-300"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-700">Has Email</p>
                  <p className="text-[11px] text-gray-500">Can contact directly</p>
                </div>
              </label>
            </div>
          </div>

          {/* Categories */}
          <div className="p-4 border-b border-gray-100">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Category</label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => handleCategoryChange(cat.value)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    selectedCategory === cat.value && !searchText
                      ? 'bg-indigo-500 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <span className="mr-1">{cat.icon}</span>{cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Text Search */}
          <div className="p-4 border-b border-gray-100">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Search by Name</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleTextSearch()}
                placeholder="Filter by name..."
                className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              />
              <Button onClick={handleTextSearch} className="px-3">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </Button>
            </div>
          </div>

          {/* Results Header */}
          <div className="p-4 border-b border-gray-100 bg-gray-50">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-700">
                {isSearching ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                    Searching...
                  </span>
                ) : (
                  `${filteredResults.length} businesses`
                )}
              </h3>
              {searchSource && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 font-medium">
                  {searchSource === 'ors' ? 'ORS' : searchSource === 'overpass' ? 'Overpass' : 'Cache'}
                </span>
              )}
            </div>
            {filteredResults.length > 0 && (
              <div className="flex gap-2">
                <span className="text-[11px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                  {noWebsiteCount} no website
                </span>
                <span className="text-[11px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                  {withPhoneCount} with phone
                </span>
              </div>
            )}
            {filteredResults.length > 0 && (
              <Button
                onClick={handleExportCSV}
                disabled={isExporting}
                className="w-full mt-3 bg-green-600 hover:bg-green-700 text-sm"
              >
                {isExporting ? 'Exporting...' : `Export ${filteredResults.length} Leads as CSV`}
              </Button>
            )}
          </div>

          {/* Results List */}
          <div>
            {!hasSearched ? (
              <div className="text-center text-gray-500 py-12 px-4">
                <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                </div>
                <p className="font-medium text-gray-700">Draw a zone to start</p>
                <p className="text-sm text-gray-500 mt-1">Click "Draw Zone on Map" then drag on the map</p>
              </div>
            ) : filteredResults.length === 0 && !isSearching ? (
              <div className="text-center text-gray-500 py-12 px-4">
                <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <p className="font-medium text-gray-700">No businesses found</p>
                <p className="text-sm text-gray-500 mt-1">Try a different category or filters</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredResults.map((element, index) => (
                  <ResultCard
                    key={`${element.type}-${element.id}`}
                    element={element}
                    index={index}
                    isSaved={savedOsIds.has(`${element.type}/${element.id}`)}
                    isEmailed={emailedOsIds.has(`${element.type}/${element.id}`)}
                    onSave={() => handleSaveLead(element)}
                    isSaving={createLead.isPending}
                    onClick={() => setSelectedBusiness(element)}
                    isSelected={selectedBusiness?.id === element.id && selectedBusiness?.type === element.type}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 relative">
        {isDrawingZone && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[100] bg-indigo-600 text-white px-4 py-2 rounded-full shadow-lg text-sm font-medium">
            Click and drag to draw a zone
          </div>
        )}
        <MapLibreMap
          center={mapCenter}
          zoom={mapZoom}
          markers={mapMarkers}
          onMarkerClick={handleMarkerClick}
          isDrawingZone={isDrawingZone}
          onZoneDrawn={handleZoneDrawn}
          drawnBounds={zoneBounds}
        />

        {/* Business Detail Modal */}
        <BusinessDetailModal
          element={selectedBusiness}
          isOpen={!!selectedBusiness}
          onClose={() => setSelectedBusiness(null)}
          isSaved={selectedBusiness ? savedOsIds.has(`${selectedBusiness.type}/${selectedBusiness.id}`) : false}
          onSave={() => selectedBusiness && handleSaveLead(selectedBusiness)}
          isSaving={createLead.isPending}
          savedLeadId={selectedLeadId}
          onSendEmail={(subject, body) => {
            if (selectedLeadId) {
              sendEmail.mutate({ leadId: selectedLeadId, subject, body });
            }
          }}
          onGenerateDraft={() => {
            if (selectedLeadId) {
              generateDraft.mutate(selectedLeadId);
            }
          }}
          emailDraft={generateDraft.data || null}
          isGeneratingDraft={generateDraft.isPending}
          isSendingEmail={sendEmail.isPending}
          emailSent={sendEmail.isSuccess}
          onDiscoverEmail={() => {
            if (selectedLeadId) {
              discoverEmail.mutate(selectedLeadId, {
                onSuccess: (data) => {
                  setDiscoveredEmail(data.email);
                  setDiscoveredSource(data.source);
                },
              });
            }
          }}
          isDiscoveringEmail={discoverEmail.isPending}
          discoveredEmail={discoveredEmail}
          discoveredSource={discoveredSource}
        />
      </div>
    </div>
  );
};

// ResultCard
interface ResultCardProps {
  element: OverpassElement;
  index: number;
  isSaved: boolean;
  isEmailed: boolean;
  onSave: () => void;
  isSaving: boolean;
  onClick: () => void;
  isSelected: boolean;
}

const ResultCard = ({ element, index, isSaved, isEmailed, onSave, isSaving, onClick, isSelected }: ResultCardProps) => {
  const tags = element.tags || {};
  const name = tags.name || 'Unknown Business';
  const category = tags.amenity || tags.shop || tags.office || 'Business';
  const address = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
  const hasWebsite = !!tags.website && tags.website.trim() !== '';
  const hasPhone = !!tags.phone && tags.phone.trim() !== '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.02, 0.5) }}
      onClick={onClick}
      className={`p-3 cursor-pointer transition-all border-l-3 ${
        isSelected ? 'bg-indigo-50 border-l-indigo-500' : 'hover:bg-gray-50 border-l-transparent'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="text-sm font-medium text-gray-900 truncate">{name}</h4>
            {!hasWebsite && (
              <span className="flex-shrink-0 text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold border border-amber-200">
                NO SITE
              </span>
            )}
            {isEmailed && (
              <span className="flex-shrink-0 text-[9px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-bold border border-green-200">
                EMAILED
              </span>
            )}
          </div>
          <p className="text-xs text-indigo-600 capitalize mt-0.5">{category}</p>
          {address && <p className="text-[11px] text-gray-500 mt-1 truncate">📍 {address}</p>}
          {hasPhone && <p className="text-[11px] text-gray-500 mt-0.5">📞 {tags.phone}</p>}
        </div>
        <Button
          variant={isSaved ? 'secondary' : 'primary'}
          onClick={(e) => { e.stopPropagation(); onSave(); }}
          disabled={isSaved || isSaving}
          className="text-[11px] px-2.5 py-1 flex-shrink-0"
        >
          {isSaved ? 'Saved' : 'Save'}
        </Button>
      </div>
    </motion.div>
  );
};
