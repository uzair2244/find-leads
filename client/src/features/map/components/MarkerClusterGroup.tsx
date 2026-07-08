import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

// Fix for default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

export interface MarkerData {
  id: string;
  position: [number, number];
  icon?: L.Icon;
  popupContent?: string;
  onClick?: () => void;
}

interface MarkerClusterGroupProps {
  markers: MarkerData[];
  maxClusterRadius?: number;
  disableClusteringAtZoom?: number;
}

const MarkerClusterGroup = ({
  markers,
  maxClusterRadius = 50,
  disableClusteringAtZoom = 18,
}: MarkerClusterGroupProps) => {
  const map = useMap();
  const clusterGroupRef = useRef<any>(null);
  const markersMapRef = useRef<Map<string, L.Marker>>(new Map());

  useEffect(() => {
    if (!map) return;

    const clusterGroup = (L as any).markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      disableClusteringAtZoom,
    });

    map.addLayer(clusterGroup);
    clusterGroupRef.current = clusterGroup;

    return () => {
      if (clusterGroupRef.current) {
        map.removeLayer(clusterGroupRef.current);
        clusterGroupRef.current = null;
      }
      markersMapRef.current.clear();
    };
  }, [map, maxClusterRadius, disableClusteringAtZoom]);

  useEffect(() => {
    if (!clusterGroupRef.current) return;

    const clusterGroup = clusterGroupRef.current;
    const currentMarkers = markersMapRef.current;

    const newMarkerIds = new Set(markers.map((m) => m.id));

    // Remove markers that are no longer in the list
    currentMarkers.forEach((marker, id) => {
      if (!newMarkerIds.has(id)) {
        clusterGroup.removeLayer(marker);
        currentMarkers.delete(id);
      }
    });

    // Add or update markers
    markers.forEach((data) => {
      let marker = currentMarkers.get(data.id);

      if (marker) {
        const currentPos = marker.getLatLng();
        if (currentPos.lat !== data.position[0] || currentPos.lng !== data.position[1]) {
          marker.setLatLng(data.position);
        }
      } else {
        const options: L.MarkerOptions = {};
        if (data.icon) {
          options.icon = data.icon;
        }

        marker = L.marker(data.position, options);

        if (data.onClick) {
          marker.on('click', (e: L.LeafletMouseEvent) => {
            L.DomEvent.stopPropagation(e);
            data.onClick!();
          });
        }

        clusterGroup.addLayer(marker);
        currentMarkers.set(data.id, marker);
      }
    });
  }, [markers]);

  return null;
};

export default MarkerClusterGroup;
