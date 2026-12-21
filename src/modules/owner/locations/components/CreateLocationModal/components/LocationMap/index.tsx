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
  html: `<div class="create-location-modal__map-pin">
    <span class="create-location-modal__map-pin-pulse"></span>
    <svg viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M16 1C7.716 1 1 7.716 1 16c0 10.68 13.06 23.43 14.08 24.4a1.33 1.33 0 0 0 1.84 0C17.94 39.43 31 26.68 31 16 31 7.716 24.284 1 16 1Z" fill="var(--cms-accent)" stroke="#ffffff" stroke-width="2"/>
      <circle cx="16" cy="16" r="5.5" fill="#ffffff"/>
    </svg>
  </div>`,
  iconAnchor: [16, 40],
  iconSize: [32, 42],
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

    const map = mapRef.current;

    window.setTimeout(() => {
      map.invalidateSize();
    }, 0);

    if (typeof ResizeObserver === "undefined" || !containerRef.current) {
      return;
    }

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
    };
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
