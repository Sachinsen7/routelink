import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import type { ComponentProps } from 'react'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import * as Location from 'expo-location'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
    ActivityIndicator,
    Animated,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native'
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type MapViewProps } from 'react-native-maps'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors } from '../constants/colors'
import { typography } from '../constants/typography'
import { useNavigationStore } from '../store/navigationStore'
import { cn } from '../utils/cn'
import type { RootStackParamList } from '../navigation/types'

type Props = NativeStackScreenProps<RootStackParamList, 'Navigation'>

const LOCATION_INTERVAL_MS = 1500 // poll every 1.5s for smooth tracking

export function NavigationScreen({ navigation, route }: Props) {
    const { routeId, originLat, originLng, destLat, destLng, originLabel, destLabel } =
        route.params

    const insets = useSafeAreaInsets()
    const mapRef = useRef<MapView>(null)
    const locationSubscription = useRef<Location.LocationSubscription | null>(null)
    const panelAnim = useRef(new Animated.Value(0)).current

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

    // ─── Boot: request location + load directions ───────────────────────────
    useEffect(() => {
        async function init() {
            const { status } = await Location.requestForegroundPermissionsAsync()
            if (status !== 'granted') {
                setLocationPermission(false)
                return
            }
            setLocationPermission(true)

            // Get current position first
            const pos = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.BestForNavigation,
            })

            const origin = { latitude: originLat, longitude: originLng }
            const dest = { latitude: destLat, longitude: destLng }

            await loadDirections(origin, dest, originLabel, destLabel)

            // Start watching position
            locationSubscription.current = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.BestForNavigation,
                    timeInterval: LOCATION_INTERVAL_MS,
                    distanceInterval: 5, // update every 5 meters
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

    // ─── Animate bottom panel in when directions load ────────────────────────
    useEffect(() => {
        if (phase === 'preview' || phase === 'navigating') {
            Animated.spring(panelAnim, {
                toValue: 1,
                useNativeDriver: true,
                damping: 20,
                stiffness: 180,
            }).start()
        }
    }, [phase, panelAnim])

    // ─── Fit map to route bounds when preview loads ──────────────────────────
    useEffect(() => {
        if (phase === 'preview' && directions && mapRef.current) {
            mapRef.current.fitToCoordinates(directions.polylineCoords, {
                edgePadding: { top: 80, right: 40, bottom: 320, left: 40 },
                animated: true,
            })
        }
    }, [phase, directions])

    // ─── Cleanup on unmount ──────────────────────────────────────────────────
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

    // ─── Render states ───────────────────────────────────────────────────────
    if (locationPermission === false) {
        return (
            <View style={styles.centered}>
                <MaterialCommunityIcons color={colors.brand['700']} name="map-marker-off" size={48} />
                <Text style={[styles.errorTitle]}>Location access needed</Text>
                <Text style={styles.errorBody}>
                    Please enable location permissions in your device settings to use navigation.
                </Text>
                <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>Go back</Text>
                </Pressable>
            </View>
        )
    }

    const currentStep = directions?.steps[currentStepIndex]
    const nextStep = directions?.steps[currentStepIndex + 1]
    const origin = { latitude: originLat, longitude: originLng }
    const dest = { latitude: destLat, longitude: destLng }

    const panelTranslateY = panelAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [300, 0],
    })

    return (
        <View style={styles.container}>
            {/* ── Map ── */}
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
                {/* Route polyline */}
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

                {/* Remaining route (dimmed) */}
                {directions && phase === 'navigating' && currentStepIndex > 0 && (
                    <Polyline
                        coordinates={directions.polylineCoords.slice(0, currentStepIndex * 3)}
                        geodesic
                        lineCap="round"
                        strokeColor={colors.brand['300']}
                        strokeWidth={4}
                    />
                )}

                {/* Origin marker */}
                {phase !== 'navigating' && (
                    <Marker coordinate={origin} title={storeOriginLabel || originLabel}>
                        <View style={styles.originMarker}>
                            <View style={styles.originDot} />
                        </View>
                    </Marker>
                )}

                {/* Destination marker */}
                <Marker coordinate={dest} title={storeDestLabel || destLabel}>
                    <View style={styles.destMarker}>
                        <MaterialCommunityIcons
                            color="white"
                            name="map-marker"
                            size={28}
                        />
                    </View>
                </Marker>

                {/* Step waypoint markers during navigation */}
                {phase === 'navigating' && currentStep && (
                    <Marker coordinate={currentStep.endLocation}>
                        <View style={styles.stepMarker}>
                            <MaterialCommunityIcons
                                color={colors.brand['700']}
                                name={getManeuverIcon(currentStep.maneuver)}
                                size={16}
                            />
                        </View>
                    </Marker>
                )}
            </MapView>

            {/* ── Top bar ── */}
            <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
                <Pressable
                    onPress={() => navigation.goBack()}
                    style={styles.topBarBtn}
                >
                    <Ionicons color={colors.text.primary} name="arrow-back" size={20} />
                </Pressable>

                {phase === 'navigating' && directions && (
                    <View style={styles.etaBadge}>
                        <Text style={styles.etaTime}>{directions.totalDuration}</Text>
                        <Text style={styles.etaDist}>{directions.totalDistance}</Text>
                    </View>
                )}

                {!isFollowing && (
                    <Pressable onPress={handleRecenter} style={styles.topBarBtn}>
                        <MaterialCommunityIcons
                            color={colors.brand['700']}
                            name="crosshairs-gps"
                            size={20}
                        />
                    </Pressable>
                )}
            </View>

            {/* ── Loading overlay ── */}
            {phase === 'loading' && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator color={colors.brand['700']} size="large" />
                    <Text style={styles.loadingText}>Calculating best route...</Text>
                </View>
            )}

            {/* ── Error state ── */}
            {phase === 'error' && (
                <View style={[styles.bottomPanel, { paddingBottom: insets.bottom + 16 }]}>
                    <Text style={styles.errorTitle}>Could not load route</Text>
                    <Text style={styles.errorBody}>{error}</Text>
                    <Pressable
                        onPress={() => loadDirections(origin, dest, originLabel, destLabel)}
                        style={styles.primaryBtn}
                    >
                        <Text style={styles.primaryBtnText}>Retry</Text>
                    </Pressable>
                </View>
            )}

            {/* ── Arrived state ── */}
            {phase === 'arrived' && (
                <Animated.View
                    style={[
                        styles.bottomPanel,
                        { paddingBottom: insets.bottom + 16 },
                        { transform: [{ translateY: panelTranslateY }] },
                    ]}
                >
                    <View style={styles.arrivedIcon}>
                        <MaterialCommunityIcons
                            color={colors.success['500']}
                            name="check-circle"
                            size={40}
                        />
                    </View>
                    <Text style={styles.arrivedTitle}>You've arrived!</Text>
                    <Text style={styles.arrivedBody}>
                        {storeDestLabel || destLabel}
                    </Text>
                    <Pressable
                        onPress={() => navigation.goBack()}
                        style={styles.primaryBtn}
                    >
                        <Text style={styles.primaryBtnText}>Done</Text>
                    </Pressable>
                </Animated.View>
            )}

            {/* ── Preview panel ── */}
            {phase === 'preview' && directions && (
                <Animated.View
                    style={[
                        styles.bottomPanel,
                        { paddingBottom: insets.bottom + 16 },
                        { transform: [{ translateY: panelTranslateY }] },
                    ]}
                >
                    <View style={styles.routeSummaryRow}>
                        <View style={styles.routeSummaryItem}>
                            <MaterialCommunityIcons
                                color={colors.brand['700']}
                                name="clock-outline"
                                size={20}
                            />
                            <Text style={styles.routeSummaryValue}>
                                {directions.totalDuration}
                            </Text>
                            <Text style={styles.routeSummaryLabel}>ETA</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.routeSummaryItem}>
                            <MaterialCommunityIcons
                                color={colors.brand['700']}
                                name="map-marker-distance"
                                size={20}
                            />
                            <Text style={styles.routeSummaryValue}>
                                {directions.totalDistance}
                            </Text>
                            <Text style={styles.routeSummaryLabel}>Distance</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.routeSummaryItem}>
                            <MaterialCommunityIcons
                                color={colors.brand['700']}
                                name="format-list-numbered"
                                size={20}
                            />
                            <Text style={styles.routeSummaryValue}>
                                {directions.steps.length}
                            </Text>
                            <Text style={styles.routeSummaryLabel}>Steps</Text>
                        </View>
                    </View>

                    <View style={styles.routeLabels}>
                        <View style={styles.routeLabelRow}>
                            <View style={styles.originDotSmall} />
                            <Text style={styles.routeLabelText} numberOfLines={1}>
                                {storeOriginLabel || originLabel || 'Your location'}
                            </Text>
                        </View>
                        <View style={styles.routeLabelLine} />
                        <View style={styles.routeLabelRow}>
                            <MaterialCommunityIcons
                                color={colors.brand['700']}
                                name="map-marker"
                                size={16}
                            />
                            <Text style={styles.routeLabelText} numberOfLines={1}>
                                {storeDestLabel || destLabel || 'Destination'}
                            </Text>
                        </View>
                    </View>

                    <Pressable onPress={handleStartNavigation} style={styles.primaryBtn}>
                        <MaterialCommunityIcons color="white" name="navigation" size={18} />
                        <Text style={styles.primaryBtnText}>Start Navigation</Text>
                    </Pressable>
                </Animated.View>
            )}

            {/* ── Active navigation panel ── */}
            {phase === 'navigating' && currentStep && (
                <>
                    {/* Current instruction banner */}
                    <View style={[styles.instructionBanner, { paddingTop: insets.top + 8 }]}>
                        <View style={styles.maneuverIcon}>
                            <MaterialCommunityIcons
                                color="white"
                                name={getManeuverIcon(currentStep.maneuver)}
                                size={28}
                            />
                        </View>
                        <View style={styles.instructionText}>
                            <Text style={styles.instructionMain} numberOfLines={2}>
                                {currentStep.instruction}
                            </Text>
                            <Text style={styles.instructionDist}>
                                {currentStep.distance} · {currentStep.duration}
                            </Text>
                        </View>
                    </View>

                    {/* Next step preview */}
                    {nextStep && (
                        <View style={styles.nextStepBanner}>
                            <Text style={styles.nextStepLabel}>Then</Text>
                            <MaterialCommunityIcons
                                color={colors.text.muted}
                                name={getManeuverIcon(nextStep.maneuver)}
                                size={16}
                            />
                            <Text style={styles.nextStepText} numberOfLines={1}>
                                {nextStep.instruction}
                            </Text>
                        </View>
                    )}

                    {/* Bottom nav controls */}
                    <View
                        style={[
                            styles.navControls,
                            { paddingBottom: insets.bottom + 16 },
                        ]}
                    >
                        <Pressable
                            onPress={() => navigation.goBack()}
                            style={styles.stopBtn}
                        >
                            <MaterialCommunityIcons
                                color={colors.danger['500']}
                                name="stop-circle-outline"
                                size={20}
                            />
                            <Text style={styles.stopBtnText}>End</Text>
                        </Pressable>

                        <View style={styles.stepProgress}>
                            <Text style={styles.stepProgressText}>
                                Step {currentStepIndex + 1} of {directions?.steps.length}
                            </Text>
                        </View>

                        <Pressable onPress={advanceStep} style={styles.nextBtn}>
                            <Text style={styles.nextBtnText}>Next</Text>
                            <Ionicons color={colors.brand['700']} name="chevron-forward" size={18} />
                        </Pressable>
                    </View>
                </>
            )}
        </View>
    )
}

/** Map Google maneuver strings to MaterialCommunityIcons names */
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

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F7F9FB',
    },
    centered: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
        gap: 12,
    },
    topBar: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 8,
        gap: 8,
    },
    topBarBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'white',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 6,
        elevation: 4,
    },
    etaBadge: {
        flex: 1,
        backgroundColor: 'white',
        borderRadius: 22,
        paddingHorizontal: 16,
        paddingVertical: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 6,
        elevation: 4,
    },
    etaTime: {
        fontFamily: 'Manrope_700Bold',
        fontSize: 15,
        color: '#191C1E',
    },
    etaDist: {
        fontFamily: 'Manrope_400Regular',
        fontSize: 13,
        color: '#767586',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(247,249,251,0.85)',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
    },
    loadingText: {
        fontFamily: 'Manrope_500Medium',
        fontSize: 15,
        color: '#464554',
    },
    bottomPanel: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'white',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 24,
        paddingTop: 20,
        gap: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 12,
    },
    routeSummaryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
    },
    routeSummaryItem: {
        alignItems: 'center',
        gap: 4,
        flex: 1,
    },
    routeSummaryValue: {
        fontFamily: 'Manrope_700Bold',
        fontSize: 17,
        color: '#191C1E',
    },
    routeSummaryLabel: {
        fontFamily: 'Manrope_400Regular',
        fontSize: 11,
        color: '#767586',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    divider: {
        width: 1,
        height: 40,
        backgroundColor: '#E0E3E5',
    },
    routeLabels: {
        gap: 4,
        paddingHorizontal: 4,
    },
    routeLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    routeLabelLine: {
        width: 1,
        height: 12,
        backgroundColor: '#C7C4D7',
        marginLeft: 7,
    },
    routeLabelText: {
        fontFamily: 'Manrope_500Medium',
        fontSize: 14,
        color: '#464554',
        flex: 1,
    },
    originDotSmall: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#4648D4',
        borderWidth: 2,
        borderColor: '#E1E0FF',
        marginHorizontal: 3,
    },
    primaryBtn: {
        backgroundColor: '#4648D4',
        borderRadius: 999,
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    primaryBtnText: {
        fontFamily: 'Manrope_700Bold',
        fontSize: 16,
        color: 'white',
    },
    instructionBanner: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        backgroundColor: '#4648D4',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingBottom: 16,
        gap: 12,
    },
    maneuverIcon: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    instructionText: {
        flex: 1,
        gap: 4,
    },
    instructionMain: {
        fontFamily: 'Manrope_700Bold',
        fontSize: 18,
        color: 'white',
        lineHeight: 24,
    },
    instructionDist: {
        fontFamily: 'Manrope_400Regular',
        fontSize: 13,
        color: 'rgba(255,255,255,0.75)',
    },
    nextStepBanner: {
        position: 'absolute',
        top: 120,
        left: 16,
        right: 16,
        backgroundColor: 'white',
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    nextStepLabel: {
        fontFamily: 'Manrope_600SemiBold',
        fontSize: 12,
        color: '#767586',
        textTransform: 'uppercase',
    },
    nextStepText: {
        fontFamily: 'Manrope_500Medium',
        fontSize: 13,
        color: '#464554',
        flex: 1,
    },
    navControls: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'white',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 24,
        paddingTop: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 8,
    },
    stopBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 999,
        backgroundColor: '#FFDAD6',
    },
    stopBtnText: {
        fontFamily: 'Manrope_600SemiBold',
        fontSize: 14,
        color: '#BA1A1A',
    },
    stepProgress: {
        alignItems: 'center',
    },
    stepProgressText: {
        fontFamily: 'Manrope_400Regular',
        fontSize: 12,
        color: '#767586',
    },
    nextBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 999,
        backgroundColor: '#E1E0FF',
    },
    nextBtnText: {
        fontFamily: 'Manrope_600SemiBold',
        fontSize: 14,
        color: '#4648D4',
    },
    originMarker: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: 'white',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
    originDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#4648D4',
    },
    destMarker: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#4648D4',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#4648D4',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
    },
    stepMarker: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'white',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#4648D4',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 4,
    },
    errorTitle: {
        fontFamily: 'Manrope_700Bold',
        fontSize: 18,
        color: '#191C1E',
        textAlign: 'center',
    },
    errorBody: {
        fontFamily: 'Manrope_400Regular',
        fontSize: 14,
        color: '#767586',
        textAlign: 'center',
        lineHeight: 22,
    },
    arrivedIcon: {
        alignItems: 'center',
    },
    arrivedTitle: {
        fontFamily: 'Manrope_800ExtraBold',
        fontSize: 24,
        color: '#191C1E',
        textAlign: 'center',
    },
    arrivedBody: {
        fontFamily: 'Manrope_400Regular',
        fontSize: 14,
        color: '#767586',
        textAlign: 'center',
    },
    backBtn: {
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 999,
        backgroundColor: '#E1E0FF',
        marginTop: 8,
    },
    backBtnText: {
        fontFamily: 'Manrope_600SemiBold',
        fontSize: 15,
        color: '#4648D4',
    },
})
