import type { Trip } from '../types';

// Helper to format a Date object into YYYYMMDDTHHMMSS for ICS (floating time)
const formatToICSDateTime = (d: Date): string => {
    const pad = (num: number) => num.toString().padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
};

// Helper to escape special characters in ICS strings
const escapeICSString = (str: string): string => {
    if (!str) return '';
    return str.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
};

const generateICSContent = (trip: Trip): string => {
    const { plannerData, itineraryData } = trip;
    const cal: string[] = [];

    cal.push('BEGIN:VCALENDAR');
    cal.push('VERSION:2.0');
    cal.push(`PRODID:-//GeminiTravelAssistant//EN`);
    cal.push(`X-WR-CALNAME:Viagem para ${escapeICSString(plannerData.destination)}`);
    cal.push('CALSCALE:GREGORIAN');

    const now = new Date().toISOString().replace(/[-:.]/g, '').slice(0, 15) + 'Z'; // DTSTAMP should be UTC

    itineraryData.itinerary.forEach(day => {
        day.activities.forEach((activity, index) => {
            // Create a Date object assuming the time is in the destination's local timezone (as floating)
            const startDate = new Date(`${day.date}T${activity.time}`);
            if (isNaN(startDate.getTime())) return; // Skip activities with invalid time

            // Assume 1-hour duration for activities. A more advanced version could estimate this.
            const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

            const startStr = formatToICSDateTime(startDate);
            const endStr = formatToICSDateTime(endDate);

            cal.push('BEGIN:VEVENT');
            cal.push(`UID:${trip.id}-${day.day}-${index}@gemini-travel.assistant`);
            cal.push(`DTSTAMP:${now}`);
            cal.push(`DTSTART:${startStr}`); // Floating time
            cal.push(`DTEND:${endStr}`);   // Floating time
            cal.push(`SUMMARY:${escapeICSString(activity.description)}`);
            
            let description = `Tipo: ${activity.type}.`;
            if (activity.cost) {
                description += ` Custo estimado: ${activity.cost}.`;
            }
            cal.push(`DESCRIPTION:${escapeICSString(description)}`);

            if (activity.latitude && activity.longitude) {
                cal.push(`GEO:${activity.latitude};${activity.longitude}`);
            }

            cal.push('END:VEVENT');
        });
    });

    cal.push('END:VCALENDAR');
    return cal.join('\r\n');
};

export const downloadICSFile = (trip: Trip) => {
    const icsContent = generateICSContent(trip);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    
    // Sanitize destination name for filename
    const fileName = `roteiro_${trip.plannerData.destination.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.ics`;
    link.setAttribute('download', fileName);
    
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};