import { create } from 'zustand'
import type { LatLng, DirectionsResult, DirectionsStep } from '../api/services/maps'
import { fetchDirections } from '../api/services/maps'
import { getErrorMessage } from '../api/errors'

export type NavigationPhase = 'idle' | 'loading' | 'preview' | 'navigating' | 'arrived' | 'error'

type NavigationState = {
    phase: NavigationPhase
    origin: LatLng | null
    destination: LatLng | null
    originLabel: string
    destinationLabel: string
    directions: DirectionsResult | null
    currentStepIndex: number
    userLocation: LatLng | null
    error: string | null

    // Actions
    setUserLocation: (location: LatLng) => void
    loadDirections: (
        origin: LatLng,
        destination: LatLng,
        originLabel?: string,
        destinationLabel?: string
    ) => Promise<void>
    startNavigation: () => void
    advanceStep: () => void
    arriveAtDestination: () => void
    resetNavigation: () => void
    setPhase: (phase: NavigationPhase) => void
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
    phase: 'idle',
    origin: null,
    destination: null,
    originLabel: '',
    destinationLabel: '',
    directions: null,
    currentStepIndex: 0,
    userLocation: null,
    error: null,

    setUserLocation: (location) => {
        set({ userLocation: location })

        // Auto-advance steps based on proximity
        const { phase, directions, currentStepIndex } = get()
        if (phase !== 'navigating' || !directions) return

        const currentStep = directions.steps[currentStepIndex]
        if (!currentStep) return

        const dist = haversineDistance(location, currentStep.endLocation)
        // Advance step when within 30 meters of the step end point
        if (dist < 30 && currentStepIndex < directions.steps.length - 1) {
            set({ currentStepIndex: currentStepIndex + 1 })
        }

        // Check arrival at destination (within 50 meters)
        if (get().destination) {
            const destDist = haversineDistance(location, get().destination!)
            if (destDist < 50) {
                set({ phase: 'arrived' })
            }
        }
    },

    loadDirections: async (origin, destination, originLabel = '', destinationLabel = '') => {
        set({
            phase: 'loading',
            origin,
            destination,
            originLabel,
            destinationLabel,
            error: null,
            currentStepIndex: 0,
        })

        try {
            const directions = await fetchDirections(origin, destination, 'driving')
            set({ directions, phase: 'preview' })
        } catch (error) {
            set({ phase: 'error', error: getErrorMessage(error) })
        }
    },

    startNavigation: () => {
        set({ phase: 'navigating', currentStepIndex: 0 })
    },

    advanceStep: () => {
        const { currentStepIndex, directions } = get()
        if (!directions) return
        if (currentStepIndex < directions.steps.length - 1) {
            set({ currentStepIndex: currentStepIndex + 1 })
        } else {
            set({ phase: 'arrived' })
        }
    },

    arriveAtDestination: () => {
        set({ phase: 'arrived' })
    },

    resetNavigation: () => {
        set({
            phase: 'idle',
            origin: null,
            destination: null,
            originLabel: '',
            destinationLabel: '',
            directions: null,
            currentStepIndex: 0,
            error: null,
        })
    },

    setPhase: (phase) => set({ phase }),
}))

/** Haversine distance in meters between two lat/lng points */
function haversineDistance(a: LatLng, b: LatLng): number {
    const R = 6371000 // Earth radius in meters
    const dLat = toRad(b.latitude - a.latitude)
    const dLng = toRad(b.longitude - a.longitude)
    const sinDLat = Math.sin(dLat / 2)
    const sinDLng = Math.sin(dLng / 2)
    const c =
        sinDLat * sinDLat +
        Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * sinDLng * sinDLng
    return R * 2 * Math.atan2(Math.sqrt(c), Math.sqrt(1 - c))
}

function toRad(deg: number) {
    return (deg * Math.PI) / 180
}
