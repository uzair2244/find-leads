import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  color?: string;
  popup?: string;
}

export interface MapBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

interface MapLibreMapProps {
  center: [number, number];
  zoom: number;
  markers: MapMarker[];
  onMarkerClick?: (id: string) => void;
  onBoundsChange?: (bounds: MapBounds) => void;
  isDrawingZone?: boolean;
  onZoneDrawn?: (bounds: MapBounds) => void;
  drawnBounds?: MapBounds | null;
}

const MapLibreMap = ({
  center,
  zoom,
  markers,
  onMarkerClick,
  onBoundsChange,
  isDrawingZone,
  onZoneDrawn,
  drawnBounds,
}: MapLibreMapProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const drawStartRef = useRef<{ x: number; y: number } | null>(null);
  const drawOverlayRef = useRef<HTMLDivElement | null>(null);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: [
              'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            ],
            tileSize: 256,
            attribution: '&copy; OpenStreetMap Contributors',
          },
        },
        layers: [
          {
            id: 'osm',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center,
      zoom,
      maxZoom: 19,
    });

    map.current.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.current.addControl(new maplibregl.ScaleControl(), 'bottom-right');

    map.current.on('moveend', () => {
      if (map.current && onBoundsChange) {
        const b = map.current.getBounds();
        onBoundsChange({
          south: b.getSouth(),
          west: b.getWest(),
          north: b.getNorth(),
          east: b.getEast(),
        });
      }
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Update center/zoom
  useEffect(() => {
    if (map.current) {
      map.current.flyTo({ center, zoom, duration: 1500 });
    }
  }, [center, zoom]);

  // Update markers
  useEffect(() => {
    if (!map.current) return;

    const currentMarkers = markersRef.current;
    const newIds = new Set(markers.map((m) => m.id));

    // Remove old markers
    currentMarkers.forEach((marker, id) => {
      if (!newIds.has(id)) {
        marker.remove();
        currentMarkers.delete(id);
      }
    });

    // Add/update markers
    markers.forEach((data) => {
      let marker = currentMarkers.get(data.id);

      if (marker) {
        const pos = marker.getLngLat();
        if (pos.lng !== data.lng || pos.lat !== data.lat) {
          marker.setLngLat([data.lng, data.lat]);
        }
      } else {
        const el = document.createElement('div');
        el.style.width = '28px';
        el.style.height = '28px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = data.color || '#EF4444';
        el.style.border = '3px solid white';
        el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.3)';
        el.style.cursor = 'pointer';
        el.style.transition = 'transform 0.2s';
        el.onmouseenter = () => { el.style.transform = 'scale(1.2)'; };
        el.onmouseleave = () => { el.style.transform = 'scale(1)'; };

        marker = new maplibregl.Marker({ element: el })
          .setLngLat([data.lng, data.lat])
          .addTo(map.current!);

        if (data.popup) {
          const popup = new maplibregl.Popup({
            offset: 20,
            closeButton: true,
            maxWidth: '280px',
          }).setHTML(data.popup);

          marker.setPopup(popup);
        }

        if (onMarkerClick) {
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            onMarkerClick(data.id);
          });
        }

        currentMarkers.set(data.id, marker);
      }
    });
  }, [markers, onMarkerClick]);

  // Zone drawing
  useEffect(() => {
    if (!map.current || !isDrawingZone) return;

    const mapEl = mapContainer.current!;
    map.current.dragPan.disable();
    map.current.scrollZoom.disable();

    // Create overlay for drawing
    const overlay = document.createElement('div');
    overlay.style.position = 'absolute';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.cursor = 'crosshair';
    overlay.style.zIndex = '10';
    mapEl.appendChild(overlay);
    drawOverlayRef.current = overlay;

    // Selection box
    const selectionBox = document.createElement('div');
    selectionBox.style.position = 'absolute';
    selectionBox.style.border = '2px dashed #6366f1';
    selectionBox.style.backgroundColor = 'rgba(99, 102, 241, 0.1)';
    selectionBox.style.pointerEvents = 'none';
    selectionBox.style.display = 'none';
    overlay.appendChild(selectionBox);

    const handleMouseDown = (e: MouseEvent) => {
      drawStartRef.current = { x: e.clientX, y: e.clientY };
      selectionBox.style.display = 'block';
      selectionBox.style.left = `${e.clientX - mapEl.getBoundingClientRect().left}px`;
      selectionBox.style.top = `${e.clientY - mapEl.getBoundingClientRect().top}px`;
      selectionBox.style.width = '0px';
      selectionBox.style.height = '0px';
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!drawStartRef.current) return;
      const rect = mapEl.getBoundingClientRect();
      const start = drawStartRef.current;

      const x = Math.min(e.clientX, start.x) - rect.left;
      const y = Math.min(e.clientY, start.y) - rect.top;
      const w = Math.abs(e.clientX - start.x);
      const h = Math.abs(e.clientY - start.y);

      selectionBox.style.left = `${x}px`;
      selectionBox.style.top = `${y}px`;
      selectionBox.style.width = `${w}px`;
      selectionBox.style.height = `${h}px`;
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (!drawStartRef.current || !map.current) return;

      const start = drawStartRef.current;
      const rect = mapEl.getBoundingClientRect();

      const startLL = map.current.unproject([start.x - rect.left, start.y - rect.top]);
      const endLL = map.current.unproject([e.clientX - rect.left, e.clientY - rect.top]);

      const minLat = Math.min(startLL.lat, endLL.lat);
      const maxLat = Math.max(startLL.lat, endLL.lat);
      const minLng = Math.min(startLL.lng, endLL.lng);
      const maxLng = Math.max(startLL.lng, endLL.lng);

      // Check minimum size (roughly 100m)
      const dist = startLL.distanceTo(endLL);
      if (dist > 100 && onZoneDrawn) {
        onZoneDrawn({
          south: minLat,
          west: minLng,
          north: maxLat,
          east: maxLng,
        });
      }

      selectionBox.style.display = 'none';
      drawStartRef.current = null;
    };

    overlay.addEventListener('mousedown', handleMouseDown);
    overlay.addEventListener('mousemove', handleMouseMove);
    overlay.addEventListener('mouseup', handleMouseUp);

    return () => {
      overlay.removeEventListener('mousedown', handleMouseDown);
      overlay.removeEventListener('mousemove', handleMouseMove);
      overlay.removeEventListener('mouseup', handleMouseUp);
      map.current?.dragPan.enable();
      map.current?.scrollZoom.enable();
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    };
  }, [isDrawingZone, onZoneDrawn]);

  // Draw zone rectangle
  useEffect(() => {
    if (!map.current) return;

    // Remove existing zone layer
    if (map.current.getLayer('zone-fill')) map.current.removeLayer('zone-fill');
    if (map.current.getLayer('zone-border')) map.current.removeLayer('zone-border');
    if (map.current.getSource('zone')) map.current.removeSource('zone');

    if (drawnBounds) {
      const geojson: GeoJSON.Feature = {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [drawnBounds.west, drawnBounds.south],
            [drawnBounds.east, drawnBounds.south],
            [drawnBounds.east, drawnBounds.north],
            [drawnBounds.west, drawnBounds.north],
            [drawnBounds.west, drawnBounds.south],
          ]],
        },
        properties: {},
      };

      map.current.addSource('zone', { type: 'geojson', data: geojson });

      map.current.addLayer({
        id: 'zone-fill',
        type: 'fill',
        source: 'zone',
        paint: {
          'fill-color': '#6366f1',
          'fill-opacity': 0.15,
        },
      });

      map.current.addLayer({
        id: 'zone-border',
        type: 'line',
        source: 'zone',
        paint: {
          'line-color': '#6366f1',
          'line-width': 2,
          'line-dasharray': [5, 5],
        },
      });
    }
  }, [drawnBounds]);

  return (
    <div
      ref={mapContainer}
      style={{ width: '100%', height: '100%', position: 'relative' }}
    />
  );
};

export default MapLibreMap;
