/**
 * MapPickerScreen
 * Full-screen map + Google Places autocomplete for picking a location.
 * Used by PostRouteScreen to select origin/destination with real lat/lng.
 */
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import * as Location from 'expo-location'
import { useEffect, useRef, useState } from 'react'
import {
    ActivityIndicator,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import {
    GooglePlacesAutocomplete,
    type GooglePlaceData,
    type GooglePlaceDetail,
} from 'react-native-google-places-autocomplete'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors } from '../constants/colors'
import { reverseGeocode } from '../api/services/maps'
import type { RootStackParamList } from '../navigation/types'

type Props = NativeStackScreenProps<RootStackParamList, 'MapPicker'>

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? ''

export function MapPickerScreen({ navigation, route }: Props) {
    const { mode, initialLat, initialLng, initialLabel } = route.params
    const insets = useSafeAreaInsets()
    const mapRef = useRef<MapView>(null)

    const [selectedCoord, setSelectedCoord] = useState<{
        latitude: number
        longitude: number
    } | null>(
        initialLat && initialLng
            ? { latitude: initialLat, longitude: initialLng }
            : null
    )
    const [selectedLabel, setSelectedLabel] = useState(initialLabel ?? '')
    const [isReverseGeocoding, setIsReverseGeocoding] = useState(false)
    const [userLocation, setUserLocation] = useState<{
        latitude: number
        longitude: number
    } | null>(null)

    // Get user location on mount
    useEffect(() => {
        async function getLocation() {
            const { status } = await Location.requestForegroundPermissionsAsync()
            if (status !== 'granted') return

            const pos = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            })
            const coords = {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
            }
            setUserLocation(coords)

            // If no initial location, center on user
            if (!initialLat || !initialLng) {
                setSelectedCoord(coords)
                mapRef.current?.animateToRegion(
                    {
                        ...coords,
                        latitudeDelta: 0.01,
                        longitudeDelta: 0.01,
                    },
                    600
                )
                // Reverse geocode user location
                setIsReverseGeocoding(true)
                try {
                    const label = await reverseGeocode(coords)
                    setSelectedLabel(label)
                } finally {
                    setIsReverseGeocoding(false)
                }
            }
        }
        getLocation()
    }, [initialLat, initialLng])

    async function handleMapPress(e: { nativeEvent: { coordinate: { latitude: number; longitude: number } } }) {
        const coord = e.nativeEvent.coordinate
        setSelectedCoord(coord)
        setIsReverseGeocoding(true)
        try {
            const label = await reverseGeocode(coord)
            setSelectedLabel(label)
        } finally {
            setIsReverseGeocoding(false)
        }
    }

    function handleConfirm() {
        if (!selectedCoord || !selectedLabel) return
        navigation.navigate('PostRoute', {
            pickedLocation: {
                mode,
                latitude: selectedCoord.latitude,
                longitude: selectedCoord.longitude,
                label: selectedLabel,
            },
        })
    }

    const initialRegion = selectedCoord
        ? {
              latitude: selectedCoord.latitude,
              longitude: selectedCoord.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
          }
        : {
              latitude: 12.9716,
              longitude: 77.5946,
              latitudeDelta: 0.1,
              longitudeDelta: 0.1,
          }

    return (
        <View style={styles.container}>
            {/* Map */}
            <MapView
                ref={mapRef}
                initialRegion={initialRegion}
                onPress={handleMapPress}
                provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                showsMyLocationButton={false}
                showsUserLocation
                style={StyleSheet.absoluteFillObject}
            >
                {selectedCoord && (
                    <Marker coordinate={selectedCoord} draggable onDragEnd={handleMapPress}>
                        <View style={styles.pinContainer}>
                            <MaterialCommunityIcons
                                color="white"
                                name="map-marker"
                                size={32}
                            />
                        </View>
                    </Marker>
                )}
            </MapView>

            {/* Top search bar */}
            <View style={[styles.searchContainer, { paddingTop: insets.top + 8 }]}>
                <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons color={colors.text.primary} name="arrow-back" size={20} />
                </Pressable>

                <View style={styles.autocompleteWrapper}>
                    <GooglePlacesAutocomplete
                        debounce={300}
                        enablePoweredByContainer={false}
                        fetchDetails
                        keyboardShouldPersistTaps="handled"
                        minLength={2}
                        onPress={(data: GooglePlaceData, details: GooglePlaceDetail | null) => {
                            if (!details?.geometry?.location) return
                            const coord = {
                                latitude: details.geometry.location.lat,
                                longitude: details.geometry.location.lng,
                            }
                            setSelectedCoord(coord)
                            setSelectedLabel(data.description)
                            mapRef.current?.animateToRegion(
                                {
                                    ...coord,
                                    latitudeDelta: 0.008,
                                    longitudeDelta: 0.008,
                                },
                                600
                            )
                        }}
                        placeholder={
                            mode === 'origin' ? 'Search pickup location...' : 'Search destination...'
                        }
                        query={{
                            key: GOOGLE_MAPS_API_KEY,
                            language: 'en',
                        }}
                        styles={{
                            container: { flex: 1 },
                            textInput: {
                                height: 44,
                                borderRadius: 22,
                                backgroundColor: 'white',
                                paddingHorizontal: 16,
                                fontFamily: 'Manrope_400Regular',
                                fontSize: 14,
                                color: '#191C1E',
                                shadowColor: '#000',
                                shadowOffset: { width: 0, height: 2 },
                                shadowOpacity: 0.1,
                                shadowRadius: 6,
                                elevation: 4,
                            },
                            listView: {
                                backgroundColor: 'white',
                                borderRadius: 16,
                                marginTop: 4,
                                shadowColor: '#000',
                                shadowOffset: { width: 0, height: 4 },
                                shadowOpacity: 0.12,
                                shadowRadius: 12,
                                elevation: 8,
                            },
                            row: {
                                paddingHorizontal: 16,
                                paddingVertical: 12,
                            },
                            description: {
                                fontFamily: 'Manrope_400Regular',
                                fontSize: 14,
                                color: '#191C1E',
                            },
                            poweredContainer: { display: 'none' },
                        }}
                    />
                </View>
            </View>

            {/* Bottom confirm panel */}
            <View style={[styles.bottomPanel, { paddingBottom: insets.bottom + 16 }]}>
                <View style={styles.selectedInfo}>
                    <View style={styles.pinDot} />
                    <View style={styles.selectedTextContainer}>
                        {isReverseGeocoding ? (
                            <ActivityIndicator color={colors.brand['700']} size="small" />
                        ) : (
                            <>
                                <Text style={styles.selectedLabel} numberOfLines={1}>
                                    {selectedLabel || 'Tap the map to select a location'}
                                </Text>
                                {selectedCoord && (
                                    <Text style={styles.selectedCoords}>
                                        {selectedCoord.latitude.toFixed(5)},{' '}
                                        {selectedCoord.longitude.toFixed(5)}
                                    </Text>
                                )}
                            </>
                        )}
                    </View>
                </View>

                <Pressable
                    disabled={!selectedCoord || !selectedLabel || isReverseGeocoding}
                    onPress={handleConfirm}
                    style={[
                        styles.confirmBtn,
                        (!selectedCoord || !selectedLabel || isReverseGeocoding) &&
                            styles.confirmBtnDisabled,
                    ]}
                >
                    <Text style={styles.confirmBtnText}>
                        {mode === 'origin' ? 'Set Pickup' : 'Set Destination'}
                    </Text>
                </Pressable>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    searchContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingHorizontal: 16,
        paddingBottom: 8,
        gap: 8,
    },
    backBtn: {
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
        marginTop: 0,
    },
    autocompleteWrapper: {
        flex: 1,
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
    selectedInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    pinDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#4648D4',
        borderWidth: 2,
        borderColor: '#E1E0FF',
    },
    selectedTextContainer: {
        flex: 1,
        gap: 2,
    },
    selectedLabel: {
        fontFamily: 'Manrope_600SemiBold',
        fontSize: 15,
        color: '#191C1E',
    },
    selectedCoords: {
        fontFamily: 'Manrope_400Regular',
        fontSize: 12,
        color: '#767586',
    },
    confirmBtn: {
        backgroundColor: '#4648D4',
        borderRadius: 999,
        height: 56,
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmBtnDisabled: {
        opacity: 0.45,
    },
    confirmBtnText: {
        fontFamily: 'Manrope_700Bold',
        fontSize: 16,
        color: 'white',
    },
    pinContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#4648D4',
        shadowColor: '#4648D4',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
    },
})
