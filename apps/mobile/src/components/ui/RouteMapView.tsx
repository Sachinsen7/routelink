/**
 * RouteMapView
 * Displays a real Google Map with the route polyline between two points.
 * Replaces the static image in RouteDetailScreen.
 */
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps'

import { colors } from '../../constants/colors'
import { fetchDirections, type LatLng, type DirectionsResult } from '../../api/services/maps'

type RouteMapViewProps = {
    fromLat: number
    fromLng: number
    toLat: number
    toLng: number
    fromLabel?: string
    toLabel?: string
    height?: number
    borderRadius?: number
}

export function RouteMapView({
    fromLat,
    fromLng,
    toLat,
    toLng,
    fromLabel,
    toLabel,
    height = 288,
    borderRadius = 24,
}: RouteMapViewProps) {
    const mapRef = useRef<MapView>(null)
    const [directions, setDirections] = useState<DirectionsResult | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const hasValidCoords =
        fromLat !== 0 || fromLng !== 0 || toLat !== 0 || toLng !== 0

    const origin: LatLng = { latitude: fromLat, longitude: fromLng }
    const dest: LatLng = { latitude: toLat, longitude: toLng }

    useEffect(() => {
        if (!hasValidCoords) return

        let cancelled = false

        async function load() {
            setLoading(true)
            setError(null)
            try {
                const result = await fetchDirections(origin, dest, 'driving')
                if (!cancelled) {
                    setDirections(result)
                }
            } catch (err) {
                if (!cancelled) {
                    setError('Could not load route map')
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        load()

        return () => {
            cancelled = true
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fromLat, fromLng, toLat, toLng])

    // Fit map to route bounds once directions load
    useEffect(() => {
        if (directions && mapRef.current) {
            mapRef.current.fitToCoordinates(directions.polylineCoords, {
                edgePadding: { top: 32, right: 32, bottom: 32, left: 32 },
                animated: false,
            })
        }
    }, [directions])

    // Fallback region when no valid coords
    const fallbackRegion = {
        latitude: 20.5937,
        longitude: 78.9629,
        latitudeDelta: 15,
        longitudeDelta: 15,
    }

    const initialRegion = hasValidCoords
        ? {
              latitude: (fromLat + toLat) / 2,
              longitude: (fromLng + toLng) / 2,
              latitudeDelta: Math.abs(toLat - fromLat) * 1.5 + 0.05,
              longitudeDelta: Math.abs(toLng - fromLng) * 1.5 + 0.05,
          }
        : fallbackRegion

    return (
        <View style={[styles.container, { height, borderRadius, overflow: 'hidden' }]}>
            <MapView
                ref={mapRef}
                initialRegion={initialRegion}
                liteMode={false}
                mapType="standard"
                provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                scrollEnabled={false}
                showsCompass={false}
                showsMyLocationButton={false}
                showsPointsOfInterests
                showsTraffic={false}
                style={StyleSheet.absoluteFillObject}
                zoomEnabled={false}
            >
                {/* Route polyline */}
                {directions && (
                    <Polyline
                        coordinates={directions.polylineCoords}
                        geodesic
                        lineCap="round"
                        lineJoin="round"
                        strokeColor={colors.brand['700']}
                        strokeWidth={4}
                    />
                )}

                {/* Origin marker */}
                {hasValidCoords && (
                    <Marker coordinate={origin} title={fromLabel}>
                        <View style={styles.originMarker}>
                            <View style={styles.originDot} />
                        </View>
                    </Marker>
                )}

                {/* Destination marker */}
                {hasValidCoords && (
                    <Marker coordinate={dest} title={toLabel}>
                        <View style={styles.destMarker}>
                            <MaterialCommunityIcons color="white" name="map-marker" size={20} />
                        </View>
                    </Marker>
                )}
            </MapView>

            {/* Loading overlay */}
            {loading && (
                <View style={styles.overlay}>
                    <ActivityIndicator color={colors.brand['700']} size="small" />
                </View>
            )}

            {/* No coords placeholder */}
            {!hasValidCoords && !loading && (
                <View style={styles.overlay}>
                    <MaterialCommunityIcons
                        color={colors.text.muted}
                        name="map-outline"
                        size={32}
                    />
                    <Text style={styles.placeholderText}>Map preview unavailable</Text>
                </View>
            )}

            {/* Route info badge */}
            {directions && (
                <View style={styles.infoBadge}>
                    <Text style={styles.infoBadgeText}>
                        {directions.totalDistance} · {directions.totalDuration}
                    </Text>
                </View>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        backgroundColor: '#E6E8EA',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(247,249,251,0.7)',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    placeholderText: {
        fontFamily: 'Manrope_400Regular',
        fontSize: 13,
        color: '#767586',
    },
    originMarker: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: 'white',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 3,
    },
    originDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#4648D4',
    },
    destMarker: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#4648D4',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#4648D4',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.35,
        shadowRadius: 6,
        elevation: 6,
    },
    infoBadge: {
        position: 'absolute',
        bottom: 10,
        left: 10,
        backgroundColor: 'rgba(255,255,255,0.92)',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    infoBadgeText: {
        fontFamily: 'Manrope_600SemiBold',
        fontSize: 12,
        color: '#191C1E',
    },
})
