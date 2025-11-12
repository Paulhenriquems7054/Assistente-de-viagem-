import React, { useEffect, useRef } from 'react';
import type { Activity } from '../types';

// Declara a variável global L do Leaflet para o TypeScript
declare const L: any;

interface DayMapViewProps {
    activities: Activity[];
    center: { lat: number; lng: number };
}

const markerIconUrls: { [key: string]: string } = {
    Food: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    Tour: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    Culture: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
    Transport: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-yellow.png',
    Lodging: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-grey.png',
    'Free Time': 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    Default: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
};

const createMarkerIcon = (type: Activity['type']) => {
    const iconUrl = markerIconUrls[type] || markerIconUrls.Default;
    return new L.Icon({
        iconUrl,
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });
};

export const DayMapView: React.FC<DayMapViewProps> = ({ activities, center }) => {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<any>(null);

    useEffect(() => {
        if (!mapContainerRef.current || typeof L === 'undefined') return;
        
        if (mapInstanceRef.current) {
            mapInstanceRef.current.remove();
        }

        const map = L.map(mapContainerRef.current, {
            scrollWheelZoom: true, // Allow zoom for better inspection
            dragging: true,
            zoomControl: true,
        }).setView([center.lat, center.lng], 12);
        
        mapInstanceRef.current = map;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        const markers: any[] = [];
        activities.forEach(activity => {
            if (activity.latitude != null && activity.longitude != null) {
                const marker = L.marker([activity.latitude, activity.longitude], { icon: createMarkerIcon(activity.type) })
                    .addTo(map)
                    .bindPopup(`<b>${activity.time}</b><br>${activity.description}`);
                markers.push(marker);
            }
        });

        if (markers.length > 0) {
            const group = L.featureGroup(markers);
            map.fitBounds(group.getBounds().pad(0.5));
        } else {
             map.setView([center.lat, center.lng], 12);
        }

        return () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, [activities, center]);

    return <div ref={mapContainerRef} className="w-full h-full" />;
};
