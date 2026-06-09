/**
 * Google Maps Directions API service
 * Fetches real route polylines, steps, distance, and ETA.
 */

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? ''

export type LatLng = {
    latitude: number
    longitude: number
}

export type DirectionsStep = {
    instruction: string // HTML stripped
    distance: string // e.g. "1.2 km"
    duration: string // e.g. "3 mins"
    startLocation: LatLng
    endLocation: LatLng
    maneuver?: string // e.g. "turn-left", "roundabout-right"
}

export type DirectionsResult = {
    polylineCoords: LatLng[]
    steps: DirectionsStep[]
    totalDistance: string
    totalDuration: string
    totalDurationSeconds: number
    totalDistanceMeters: number
    bounds: {
        northeast: LatLng
        southwest: LatLng
    }
}

/** Decode a Google encoded polyline string into lat/lng array */
function decodePolyline(encoded: string): LatLng[] {
    const coords: LatLng[] = []
    let index = 0
    let lat = 0
    let lng = 0

    while (index < encoded.length) {
        let shift = 0
        let result = 0
        let byte: number

        do {
            byte = encoded.charCodeAt(index++) - 63
            result |= (byte & 0x1f) << shift
            shift += 5
        } while (byte >= 0x20)

        const deltaLat = result & 1 ? ~(result >> 1) : result >> 1
        lat += deltaLat

        shift = 0
        result = 0

        do {
            byte = encoded.charCodeAt(index++) - 63
            result |= (byte & 0x1f) << shift
            shift += 5
        } while (byte >= 0x20)

        const deltaLng = result & 1 ? ~(result >> 1) : result >> 1
        lng += deltaLng

        coords.push({ latitude: lat / 1e5, longitude: lng / 1e5 })
    }

    return coords
}

/** Strip HTML tags from Google's instruction strings */
function stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
}

/**
 * Fetch turn-by-turn directions between two points.
 * Uses Google Directions API v2 (Routes API).
 */
export async function fetchDirections(
    origin: LatLng,
    destination: LatLng,
    mode: 'driving' | 'walking' | 'bicycling' | 'transit' = 'driving'
): Promise<DirectionsResult> {
    const url =
        `https://maps.googleapis.com/maps/api/directions/json` +
        `?origin=${origin.latitude},${origin.longitude}` +
        `&destination=${destination.latitude},${destination.longitude}` +
        `&mode=${mode}` +
        `&key=${GOOGLE_MAPS_API_KEY}`

    const response = await fetch(url)
    const data = await response.json()

    if (data.status !== 'OK' || !data.routes?.length) {
        throw new Error(`Directions API error: ${data.status}`)
    }

    const route = data.routes[0]
    const leg = route.legs[0]

    const steps: DirectionsStep[] = leg.steps.map((step: any) => ({
        instruction: stripHtml(step.html_instructions),
        distance: step.distance.text,
        duration: step.duration.text,
        startLocation: {
            latitude: step.start_location.lat,
            longitude: step.start_location.lng,
        },
        endLocation: {
            latitude: step.end_location.lat,
            longitude: step.end_location.lng,
        },
        maneuver: step.maneuver,
    }))

    const polylineCoords = decodePolyline(route.overview_polyline.points)

    return {
        polylineCoords,
        steps,
        totalDistance: leg.distance.text,
        totalDuration: leg.duration.text,
        totalDurationSeconds: leg.duration.value,
        totalDistanceMeters: leg.distance.value,
        bounds: {
            northeast: {
                latitude: route.bounds.northeast.lat,
                longitude: route.bounds.northeast.lng,
            },
            southwest: {
                latitude: route.bounds.southwest.lat,
                longitude: route.bounds.southwest.lng,
            },
        },
    }
}

/**
 * Reverse geocode a lat/lng to a human-readable address.
 */
export async function reverseGeocode(location: LatLng): Promise<string> {
    const url =
        `https://maps.googleapis.com/maps/api/geocode/json` +
        `?latlng=${location.latitude},${location.longitude}` +
        `&key=${GOOGLE_MAPS_API_KEY}`

    const response = await fetch(url)
    const data = await response.json()

    if (data.status === 'OK' && data.results?.length) {
        return data.results[0].formatted_address
    }

    return `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`
}
