import { MaterialCommunityIcons } from '@expo/vector-icons'
import * as Location from 'expo-location'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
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
    const [showsUserLocation, setShowsUserLocation] = useState(false)
    const [retryKey, setRetryKey] = useState(0)

    useEffect(() => {
        let cancelled = false

        async function enableLiveLocation() {
            const { status } = await Location.getForegroundPermissionsAsync()
            const granted =
                status === 'granted'
                    ? true
                    : (await Location.requestForegroundPermissionsAsync()).status === 'granted'

            if (!cancelled && granted) {
                setShowsUserLocation(true)
            }
        }

        enableLiveLocation()

        return () => {
            cancelled = true
        }
    }, [])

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
    }, [fromLat, fromLng, toLat, toLng, retryKey])

    useEffect(() => {
        if (directions && mapRef.current) {
            mapRef.current.fitToCoordinates(directions.polylineCoords, {
                edgePadding: { top: 32, right: 32, bottom: 32, left: 32 },
                animated: false,
            })
        }
    }, [directions])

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
        <View className="w-full bg-surface-high" style={{ height, borderRadius, overflow: 'hidden' }}>
            <MapView
                ref={mapRef}
                initialRegion={initialRegion}
                liteMode={false}
                mapType="standard"
                provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                scrollEnabled={false}
                showsCompass={false}
                showsMyLocationButton={false}
                showsPointsOfInterest
                showsTraffic={false}
                showsUserLocation={showsUserLocation}
                style={StyleSheet.absoluteFillObject}
                zoomEnabled={false}
            >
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

                {hasValidCoords && (
                    <Marker coordinate={origin} title={fromLabel}>
                        <View className="h-[18px] w-[18px] items-center justify-center rounded-full bg-white" style={shadowStyles.originMarker}>
                            <View className="h-2.5 w-2.5 rounded-full bg-brand-700" />
                        </View>
                    </Marker>
                )}

                {hasValidCoords && (
                    <Marker coordinate={dest} title={toLabel}>
                        <View className="h-8 w-8 items-center justify-center rounded-full bg-brand-700" style={shadowStyles.destMarker}>
                            <MaterialCommunityIcons color="white" name="map-marker" size={20} />
                        </View>
                    </Marker>
                )}
            </MapView>

            {loading && (
                <View className="absolute inset-0 items-center justify-center gap-2 bg-[rgba(247,249,251,0.7)]">
                    <ActivityIndicator color={colors.brand['700']} size="small" />
                </View>
            )}

            {!hasValidCoords && !loading && (
                <View className="absolute inset-0 items-center justify-center gap-2 bg-[rgba(247,249,251,0.7)]">
                    <MaterialCommunityIcons
                        color={colors.text.muted}
                        name="map-outline"
                        size={32}
                    />
                    <Text className="font-manrope text-[13px] text-text-muted">
                        Map preview unavailable
                    </Text>
                </View>
            )}

            {error && !loading ? (
                <Pressable
                    className="absolute inset-0 items-center justify-center gap-2 bg-[rgba(247,249,251,0.85)]"
                    onPress={() => setRetryKey((key) => key + 1)}
                >
                    <MaterialCommunityIcons
                        color={colors.danger['500']}
                        name="map-marker-alert-outline"
                        size={28}
                    />
                    <Text className="font-manrope text-[13px] text-text-muted">{error}</Text>
                    <Text className="font-manrope-semibold text-xs text-brand-700">Tap to retry</Text>
                </Pressable>
            ) : null}

            {directions && (
                <View
                    className="absolute bottom-[10px] left-[10px] rounded-xl bg-white/[0.92] px-[10px] py-[5px]"
                    style={shadowStyles.infoBadge}
                >
                    <Text className="font-manrope-semibold text-xs text-text-primary">
                        {directions.totalDistance} · {directions.totalDuration}
                    </Text>
                </View>
            )}
        </View>
    )
}

const shadowStyles = StyleSheet.create({
    originMarker: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 3,
    },
    destMarker: {
        shadowColor: '#4648D4',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.35,
        shadowRadius: 6,
        elevation: 6,
    },
    infoBadge: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
})
