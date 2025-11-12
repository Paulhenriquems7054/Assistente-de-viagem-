import React, { useEffect, useRef } from 'react';
import type { ItineraryData, Activity } from '../types';

// Declara a variável global L do Leaflet para o TypeScript
declare const L: any;

interface MapViewProps {
    itineraryData: ItineraryData;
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

export const MapView: React.FC<MapViewProps> = ({ itineraryData }) => {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<any>(null);

    useEffect(() => {
        if (!mapContainerRef.current) return;
        
        // Limpa a instância do mapa anterior para evitar duplicação ao mudar de roteiro
        if (mapInstanceRef.current) {
            mapInstanceRef.current.remove();
            mapInstanceRef.current = null;
        }

        const { destinationCoordinates } = itineraryData;
        const map = L.map(mapContainerRef.current, {
            scrollWheelZoom: false,
        }).setView([destinationCoordinates.lat, destinationCoordinates.lng], 12);
        
        mapInstanceRef.current = map;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        const markers: any[] = [];
        itineraryData.itinerary.forEach(day => {
            day.activities.forEach(activity => {
                if (activity.latitude != null && activity.longitude != null) {
                    const marker = L.marker([activity.latitude, activity.longitude], { icon: createMarkerIcon(activity.type) })
                        .addTo(map)
                        .bindPopup(`<b>${activity.time} - ${activity.type}</b><br>${activity.description}`);
                    markers.push(marker);
                }
            });
        });

        if (markers.length > 0) {
            const group = L.featureGroup(markers);
            map.fitBounds(group.getBounds().pad(0.3));
        }

        return () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, [itineraryData]);

    return <div ref={mapContainerRef} className="w-full h-full" />;
};
