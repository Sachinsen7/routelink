import type { LatLng } from '../api/services/maps'

const RATE_PER_KM: Record<string, number> = {
    Bike: 5,
    Auto: 7,
    Car: 10,
    Bus: 3,
    Train: 3,
    Flight: 4,
}

const BASE_FARE: Record<string, number> = {
    Bike: 40,
    Auto: 50,
    Car: 70,
    Bus: 30,
    Train: 30,
    Flight: 500,
}

function toRad(deg: number) {
    return (deg * Math.PI) / 180
}

export function haversineDistanceKm(a: LatLng, b: LatLng): number {
    const earthRadiusKm = 6371
    const dLat = toRad(b.latitude - a.latitude)
    const dLng = toRad(b.longitude - a.longitude)
    const sinDLat = Math.sin(dLat / 2)
    const sinDLng = Math.sin(dLng / 2)
    const h =
        sinDLat * sinDLat +
        Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * sinDLng * sinDLng
    return earthRadiusKm * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function estimateFare(distanceKm: number, transportMode: string): number {
    const rate = RATE_PER_KM[transportMode] ?? RATE_PER_KM.Car
    const base = BASE_FARE[transportMode] ?? BASE_FARE.Car
    const fare = base + distanceKm * rate
    return Math.max(base, Math.round(fare / 10) * 10)
}
