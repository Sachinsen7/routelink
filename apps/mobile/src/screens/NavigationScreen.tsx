import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import type { ComponentProps } from 'react'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import * as Location from 'expo-location'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type MapViewProps } from 'react-native-maps'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors } from '../constants/colors'
import { spring } from '../constants/motion'
import { useNavigationStore } from '../store/navigationStore'
import type { RootStackParamList } from '../navigation/types'

type Props = NativeStackScreenProps<RootStackParamList, 'Navigation'>

const LOCATION_INTERVAL_MS = 1500

export function NavigationScreen({ navigation, route }: Props) {
    const { routeId, originLat, originLng, destLat, destLng, originLabel, destLabel } =
        route.params

    const insets = useSafeAreaInsets()
    const mapRef = useRef<MapView>(null)
    const locationSubscription = useRef<Location.LocationSubscription | null>(null)
    const panelAnim = useSharedValue(0)

    const {
        phase,
        directions,
        currentStepIndex,
        userLocation,
        originLabel: storeOriginLabel,
        destinationLabel: storeDestLabel,
        loadDirections,
        startNavigation,
        advanceStep,
        resetNavigation,
        setUserLocation,
        error,
    } = useNavigationStore()

    const [locationPermission, setLocationPermission] = useState<boolean | null>(null)
    const [isFollowing, setIsFollowing] = useState(true)

    useEffect(() => {
        async function init() {
            const { status } = await Location.requestForegroundPermissionsAsync()
            if (status !== 'granted') {
                setLocationPermission(false)
                return
            }
            setLocationPermission(true)

            const pos = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.BestForNavigation,
            })

            const origin = { latitude: originLat, longitude: originLng }
            const dest = { latitude: destLat, longitude: destLng }

            await loadDirections(origin, dest, originLabel, destLabel)

            locationSubscription.current = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.BestForNavigation,
                    timeInterval: LOCATION_INTERVAL_MS,
                    distanceInterval: 5,
                },
                (location) => {
                    const coords = {
                        latitude: location.coords.latitude,
                        longitude: location.coords.longitude,
                    }
                    setUserLocation(coords)

                    if (isFollowing && mapRef.current) {
                        mapRef.current.animateCamera(
                            {
                                center: coords,
                                heading: location.coords.heading ?? 0,
                                pitch: 45,
                                zoom: 17,
                            },
                            { duration: 800 }
                        )
                    }
                }
            )
        }

        init()

        return () => {
            locationSubscription.current?.remove()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        if (phase === 'preview' || phase === 'navigating') {
            panelAnim.value = withSpring(1, spring.panel)
        }
    }, [phase, panelAnim])

    useEffect(() => {
        if (phase === 'preview' && directions && mapRef.current) {
            mapRef.current.fitToCoordinates(directions.polylineCoords, {
                edgePadding: { top: 80, right: 40, bottom: 320, left: 40 },
                animated: true,
            })
        }
    }, [phase, directions])

    useEffect(() => {
        return () => {
            resetNavigation()
        }
    }, [resetNavigation])

    const handleStartNavigation = useCallback(() => {
        startNavigation()
        setIsFollowing(true)
        if (userLocation && mapRef.current) {
            mapRef.current.animateCamera(
                {
                    center: userLocation,
                    pitch: 45,
                    zoom: 17,
                },
                { duration: 600 }
            )
        }
    }, [startNavigation, userLocation])

    const handleRecenter = useCallback(() => {
        setIsFollowing(true)
        if (userLocation && mapRef.current) {
            mapRef.current.animateCamera(
                {
                    center: userLocation,
                    pitch: phase === 'navigating' ? 45 : 0,
                    zoom: phase === 'navigating' ? 17 : 14,
                },
                { duration: 600 }
            )
        }
    }, [userLocation, phase])

    const panelAnimatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: (1 - panelAnim.value) * 300 }],
    }))

    if (locationPermission === false) {
        return (
            <View className="flex-1 items-center justify-center gap-3 p-8">
                <MaterialCommunityIcons color={colors.brand['700']} name="map-marker-off" size={48} />
                <Text className="text-center font-manrope-bold text-lg text-text-primary">
                    Location access needed
                </Text>
                <Text className="text-center font-manrope text-sm leading-[22px] text-text-muted">
                    Please enable location permissions in your device settings to use navigation.
                </Text>
                <Pressable
                    className="mt-2 rounded-pill bg-brand-100 px-6 py-3"
                    onPress={() => navigation.goBack()}
                >
                    <Text className="font-manrope-semibold text-[15px] text-brand-700">Go back</Text>
                </Pressable>
            </View>
        )
    }

    const currentStep = directions?.steps[currentStepIndex]
    const nextStep = directions?.steps[currentStepIndex + 1]
    const origin = { latitude: originLat, longitude: originLng }
    const dest = { latitude: destLat, longitude: destLng }

    return (
        <View className="flex-1 bg-surface-base">
            <MapView
                ref={mapRef}
                followsUserLocation={false}
                initialRegion={{
                    latitude: originLat,
                    longitude: originLng,
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                }}
                mapType="standard"
                onPanDrag={() => setIsFollowing(false)}
                provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                showsBuildings
                showsCompass={false}
                showsMyLocationButton={false}
                showsTraffic={phase === 'navigating'}
                showsUserLocation
                style={StyleSheet.absoluteFillObject}
                userInterfaceStyle="light"
            >
                {directions && (
                    <Polyline
                        coordinates={directions.polylineCoords}
                        geodesic
                        lineCap="round"
                        lineJoin="round"
                        strokeColor={colors.brand['700']}
                        strokeWidth={5}
                    />
                )}

                {directions && phase === 'navigating' && currentStepIndex > 0 && (
                    <Polyline
                        coordinates={directions.polylineCoords.slice(0, currentStepIndex * 3)}
                        geodesic
                        lineCap="round"
                        strokeColor={colors.brand['300']}
                        strokeWidth={4}
                    />
                )}

                {phase !== 'navigating' && (
                    <Marker coordinate={origin} title={storeOriginLabel || originLabel}>
                        <View
                            className="h-5 w-5 items-center justify-center rounded-full bg-white"
                            style={shadowStyles.originMarker}
                        >
                            <View className="h-3 w-3 rounded-full bg-brand-700" />
                        </View>
                    </Marker>
                )}

                <Marker coordinate={dest} title={storeDestLabel || destLabel}>
                    <View
                        className="h-10 w-10 items-center justify-center rounded-full bg-brand-700"
                        style={shadowStyles.destMarker}
                    >
                        <MaterialCommunityIcons color="white" name="map-marker" size={28} />
                    </View>
                </Marker>

                {phase === 'navigating' && currentStep && (
                    <Marker coordinate={currentStep.endLocation}>
                        <View
                            className="h-8 w-8 items-center justify-center rounded-full border-2 border-brand-700 bg-white"
                            style={shadowStyles.stepMarker}
                        >
                            <MaterialCommunityIcons
                                color={colors.brand['700']}
                                name={getManeuverIcon(currentStep.maneuver)}
                                size={16}
                            />
                        </View>
                    </Marker>
                )}
            </MapView>

            <View
                className="absolute left-0 right-0 top-0 flex-row items-center justify-between gap-2 px-4 pb-2"
                style={{ paddingTop: insets.top + 8 }}
            >
                <Pressable
                    className="h-11 w-11 items-center justify-center rounded-full bg-white"
                    onPress={() => navigation.goBack()}
                    style={shadowStyles.chip}
                >
                    <Ionicons color={colors.text.primary} name="arrow-back" size={20} />
                </Pressable>

                {phase === 'navigating' && directions && (
                    <View
                        className="flex-1 flex-row items-center justify-center gap-2 rounded-[22px] bg-white px-4 py-2.5"
                        style={shadowStyles.chip}
                    >
                        <Text className="font-manrope-bold text-[15px] text-text-primary">
                            {directions.totalDuration}
                        </Text>
                        <Text className="font-manrope text-[13px] text-text-muted">
                            {directions.totalDistance}
                        </Text>
                    </View>
                )}

                {!isFollowing && (
                    <Pressable
                        className="h-11 w-11 items-center justify-center rounded-full bg-white"
                        onPress={handleRecenter}
                        style={shadowStyles.chip}
                    >
                        <MaterialCommunityIcons
                            color={colors.brand['700']}
                            name="crosshairs-gps"
                            size={20}
                        />
                    </Pressable>
                )}
            </View>

            {phase === 'loading' && (
                <View className="absolute inset-0 items-center justify-center gap-4 bg-[rgba(247,249,251,0.85)]">
                    <ActivityIndicator color={colors.brand['700']} size="large" />
                    <Text className="font-manrope-medium text-[15px] text-text-secondary">
                        Calculating best route...
                    </Text>
                </View>
            )}

            {phase === 'error' && (
                <View
                    className="absolute bottom-0 left-0 right-0 gap-4 rounded-t-[28px] bg-white px-6 pt-5"
                    style={[shadowStyles.panel, { paddingBottom: insets.bottom + 16 }]}
                >
                    <Text className="text-center font-manrope-bold text-lg text-text-primary">
                        Could not load route
                    </Text>
                    <Text className="text-center font-manrope text-sm leading-[22px] text-text-muted">
                        {error}
                    </Text>
                    <Pressable
                        className="h-14 flex-row items-center justify-center gap-2 rounded-pill bg-brand-700"
                        onPress={() => loadDirections(origin, dest, originLabel, destLabel)}
                    >
                        <Text className="font-manrope-bold text-base text-white">Retry</Text>
                    </Pressable>
                </View>
            )}

            {phase === 'arrived' && (
                <Animated.View
                    className="absolute bottom-0 left-0 right-0 gap-4 rounded-t-[28px] bg-white px-6 pt-5"
                    style={[shadowStyles.panel, { paddingBottom: insets.bottom + 16 }, panelAnimatedStyle]}
                >
                    <View className="items-center">
                        <MaterialCommunityIcons
                            color={colors.success['500']}
                            name="check-circle"
                            size={40}
                        />
                    </View>
                    <Text className="text-center font-manrope-extrabold text-2xl text-text-primary">
                        You've arrived!
                    </Text>
                    <Text className="text-center font-manrope text-sm text-text-muted">
                        {storeDestLabel || destLabel}
                    </Text>
                    <Pressable
                        className="h-14 flex-row items-center justify-center gap-2 rounded-pill bg-brand-700"
                        onPress={() => navigation.goBack()}
                    >
                        <Text className="font-manrope-bold text-base text-white">Done</Text>
                    </Pressable>
                </Animated.View>
            )}

            {phase === 'preview' && directions && (
                <Animated.View
                    className="absolute bottom-0 left-0 right-0 gap-4 rounded-t-[28px] bg-white px-6 pt-5"
                    style={[shadowStyles.panel, { paddingBottom: insets.bottom + 16 }, panelAnimatedStyle]}
                >
                    <View className="flex-row items-center justify-around">
                        <View className="flex-1 items-center gap-1">
                            <MaterialCommunityIcons
                                color={colors.brand['700']}
                                name="clock-outline"
                                size={20}
                            />
                            <Text className="font-manrope-bold text-[17px] text-text-primary">
                                {directions.totalDuration}
                            </Text>
                            <Text className="font-manrope text-[11px] uppercase tracking-[0.5px] text-text-muted">
                                ETA
                            </Text>
                        </View>
                        <View className="h-10 w-px bg-neutral-200" />
                        <View className="flex-1 items-center gap-1">
                            <MaterialCommunityIcons
                                color={colors.brand['700']}
                                name="map-marker-distance"
                                size={20}
                            />
                            <Text className="font-manrope-bold text-[17px] text-text-primary">
                                {directions.totalDistance}
                            </Text>
                            <Text className="font-manrope text-[11px] uppercase tracking-[0.5px] text-text-muted">
                                Distance
                            </Text>
                        </View>
                        <View className="h-10 w-px bg-neutral-200" />
                        <View className="flex-1 items-center gap-1">
                            <MaterialCommunityIcons
                                color={colors.brand['700']}
                                name="format-list-numbered"
                                size={20}
                            />
                            <Text className="font-manrope-bold text-[17px] text-text-primary">
                                {directions.steps.length}
                            </Text>
                            <Text className="font-manrope text-[11px] uppercase tracking-[0.5px] text-text-muted">
                                Steps
                            </Text>
                        </View>
                    </View>

                    <View className="gap-1 px-1">
                        <View className="flex-row items-center gap-2">
                            <View className="mx-[3px] h-2.5 w-2.5 rounded-full border-2 border-brand-100 bg-brand-700" />
                            <Text
                                className="flex-1 font-manrope-medium text-sm text-text-secondary"
                                numberOfLines={1}
                            >
                                {storeOriginLabel || originLabel || 'Your location'}
                            </Text>
                        </View>
                        <View className="ml-[7px] h-3 w-px bg-neutral-400" />
                        <View className="flex-row items-center gap-2">
                            <MaterialCommunityIcons
                                color={colors.brand['700']}
                                name="map-marker"
                                size={16}
                            />
                            <Text
                                className="flex-1 font-manrope-medium text-sm text-text-secondary"
                                numberOfLines={1}
                            >
                                {storeDestLabel || destLabel || 'Destination'}
                            </Text>
                        </View>
                    </View>

                    <Pressable
                        className="h-14 flex-row items-center justify-center gap-2 rounded-pill bg-brand-700"
                        onPress={handleStartNavigation}
                    >
                        <MaterialCommunityIcons color="white" name="navigation" size={18} />
                        <Text className="font-manrope-bold text-base text-white">Start Navigation</Text>
                    </Pressable>
                </Animated.View>
            )}

            {phase === 'navigating' && currentStep && (
                <>
                    <View
                        className="absolute left-0 right-0 top-0 flex-row items-center gap-3 bg-brand-700 px-4 pb-4"
                        style={{ paddingTop: insets.top + 8 }}
                    >
                        <View className="h-[52px] w-[52px] items-center justify-center rounded-full bg-white/20">
                            <MaterialCommunityIcons
                                color="white"
                                name={getManeuverIcon(currentStep.maneuver)}
                                size={28}
                            />
                        </View>
                        <View className="flex-1 gap-1">
                            <Text className="font-manrope-bold text-lg leading-6 text-white" numberOfLines={2}>
                                {currentStep.instruction}
                            </Text>
                            <Text className="font-manrope text-[13px] text-white/75">
                                {currentStep.distance} · {currentStep.duration}
                            </Text>
                        </View>
                    </View>

                    {nextStep && (
                        <View
                            className="absolute left-4 right-4 top-[120px] flex-row items-center gap-2 rounded-2xl bg-white px-4 py-2.5"
                            style={shadowStyles.banner}
                        >
                            <Text className="font-manrope-semibold text-xs uppercase text-text-muted">
                                Then
                            </Text>
                            <MaterialCommunityIcons
                                color={colors.text.muted}
                                name={getManeuverIcon(nextStep.maneuver)}
                                size={16}
                            />
                            <Text
                                className="flex-1 font-manrope-medium text-[13px] text-text-secondary"
                                numberOfLines={1}
                            >
                                {nextStep.instruction}
                            </Text>
                        </View>
                    )}

                    <View
                        className="absolute bottom-0 left-0 right-0 flex-row items-center justify-between rounded-t-3xl bg-white px-6 pt-4"
                        style={[shadowStyles.controls, { paddingBottom: insets.bottom + 16 }]}
                    >
                        <Pressable
                            className="flex-row items-center gap-1.5 rounded-pill bg-danger-100 px-4 py-2.5"
                            onPress={() => navigation.goBack()}
                        >
                            <MaterialCommunityIcons
                                color={colors.danger['500']}
                                name="stop-circle-outline"
                                size={20}
                            />
                            <Text className="font-manrope-semibold text-sm text-danger-500">End</Text>
                        </Pressable>

                        <View className="items-center">
                            <Text className="font-manrope text-xs text-text-muted">
                                Step {currentStepIndex + 1} of {directions?.steps.length}
                            </Text>
                        </View>

                        <Pressable
                            className="flex-row items-center gap-1 rounded-pill bg-brand-100 px-4 py-2.5"
                            onPress={advanceStep}
                        >
                            <Text className="font-manrope-semibold text-sm text-brand-700">Next</Text>
                            <Ionicons color={colors.brand['700']} name="chevron-forward" size={18} />
                        </Pressable>
                    </View>
                </>
            )}
        </View>
    )
}

function getManeuverIcon(
    maneuver?: string
): ComponentProps<typeof MaterialCommunityIcons>['name'] {
    if (!maneuver) return 'arrow-up'
    if (maneuver.includes('left')) return 'arrow-top-left'
    if (maneuver.includes('right')) return 'arrow-top-right'
    if (maneuver.includes('uturn')) return 'arrow-u-down-left'
    if (maneuver.includes('roundabout')) return 'rotate-right'
    if (maneuver.includes('merge')) return 'merge'
    if (maneuver.includes('ramp')) return 'road-variant'
    if (maneuver.includes('ferry')) return 'ferry'
    return 'arrow-up'
}

const shadowStyles = StyleSheet.create({
    chip: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 6,
        elevation: 4,
    },
    panel: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 12,
    },
    banner: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    controls: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 8,
    },
    originMarker: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
    destMarker: {
        shadowColor: '#4648D4',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
    },
    stepMarker: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 4,
    },
})
