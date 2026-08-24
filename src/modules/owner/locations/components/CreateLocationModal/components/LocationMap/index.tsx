import { useEffect, useRef } from "react";
import L, {
  type LatLngExpression,
  type LeafletMouseEvent,
  type Map as LeafletMap,
} from "leaflet";
import { MAP_CONFIG } from "@shared/constants";
import "leaflet/dist/leaflet.css";
import "./styles.scss";

interface LocationMapProps {
  open: boolean;
  disabled?: boolean;
  position?: {
    lat: number;
    lng: number;
  };
  onSelect: (position: { lat: number; lng: number }) => void;
}

const defaultCenter: LatLngExpression = MAP_CONFIG.DEFAULT_CENTER;

const selectedLocationIcon = L.divIcon({
  className: "create-location-modal__map-marker",
  html: "<span></span>",
  iconAnchor: [10, 28],
  iconSize: [20, 28],
});

export function LocationMap({
  open,
  disabled,
  position,
  onSelect,
}: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = L.map(containerRef.current, {
      scrollWheelZoom: true,
      zoomControl: false,
    }).setView(defaultCenter, MAP_CONFIG.DEFAULT_ZOOM);

    L.tileLayer(MAP_CONFIG.TILE_URL, {
      attribution: MAP_CONFIG.ATTRIBUTION,
      subdomains: MAP_CONFIG.SUBDOMAINS,
      maxZoom: MAP_CONFIG.MAX_ZOOM,
    }).addTo(map);

    L.control.zoom({ position: "bottomleft" }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;

    if (!map) {
      return;
    }

    const handleMapClick = (event: LeafletMouseEvent) => {
      if (disabled) {
        return;
      }

      onSelect({
        lat: event.latlng.lat,
        lng: event.latlng.lng,
      });
    };

    map.on("click", handleMapClick);

    return () => {
      map.off("click", handleMapClick);
    };
  }, [disabled, onSelect]);

  useEffect(() => {
    if (!open || !mapRef.current) {
      return;
    }

    window.setTimeout(() => {
      mapRef.current?.invalidateSize();
    }, 0);
  }, [open]);

  useEffect(() => {
    if (!mapRef.current || !position) {
      return;
    }

    const nextPosition: LatLngExpression = [position.lat, position.lng];

    if (!markerRef.current) {
      markerRef.current = L.marker(nextPosition, {
        icon: selectedLocationIcon,
      }).addTo(mapRef.current);
    } else {
      markerRef.current.setLatLng(nextPosition);
    }

    mapRef.current.setView(
      nextPosition,
      Math.max(mapRef.current.getZoom(), 15),
    );
  }, [position]);

  return (
    <div
      className="create-location-modal__map"
      ref={containerRef}
      aria-label="Bản đồ chọn vị trí địa điểm"
    />
  );
}
