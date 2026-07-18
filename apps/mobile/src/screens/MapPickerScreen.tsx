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
import { cn } from '../utils/cn'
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

    const confirmDisabled = !selectedCoord || !selectedLabel || isReverseGeocoding

    return (
        <View className="flex-1">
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
                        <View
                            className="h-10 w-10 items-center justify-center rounded-full bg-brand-700"
                            style={shadowStyles.pinContainer}
                        >
                            <MaterialCommunityIcons
                                color="white"
                                name="map-marker"
                                size={32}
                            />
                        </View>
                    </Marker>
                )}
            </MapView>

            <View
                className="absolute left-0 right-0 top-0 flex-row items-start gap-2 px-4 pb-2"
                style={{ paddingTop: insets.top + 8 }}
            >
                <Pressable
                    className="h-11 w-11 items-center justify-center rounded-full bg-white"
                    onPress={() => navigation.goBack()}
                    style={shadowStyles.backBtn}
                >
                    <Ionicons color={colors.text.primary} name="arrow-back" size={20} />
                </Pressable>

                <View className="flex-1">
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

            <View
                className="absolute bottom-0 left-0 right-0 gap-4 rounded-t-[28px] bg-white px-6 pt-5"
                style={[shadowStyles.bottomPanel, { paddingBottom: insets.bottom + 16 }]}
            >
                <View className="flex-row items-center gap-3">
                    <View className="h-3 w-3 rounded-full border-2 border-brand-100 bg-brand-700" />
                    <View className="flex-1 gap-0.5">
                        {isReverseGeocoding ? (
                            <ActivityIndicator color={colors.brand['700']} size="small" />
                        ) : (
                            <>
                                <Text
                                    className="font-manrope-semibold text-[15px] text-text-primary"
                                    numberOfLines={1}
                                >
                                    {selectedLabel || 'Tap the map to select a location'}
                                </Text>
                                {selectedCoord && (
                                    <Text className="font-manrope text-xs text-text-muted">
                                        {selectedCoord.latitude.toFixed(5)},{' '}
                                        {selectedCoord.longitude.toFixed(5)}
                                    </Text>
                                )}
                            </>
                        )}
                    </View>
                </View>

                <Pressable
                    className={cn(
                        'h-14 items-center justify-center rounded-pill bg-brand-700',
                        confirmDisabled && 'opacity-45'
                    )}
                    disabled={confirmDisabled}
                    onPress={handleConfirm}
                >
                    <Text className="font-manrope-bold text-base text-white">
                        {mode === 'origin' ? 'Set Pickup' : 'Set Destination'}
                    </Text>
                </Pressable>
            </View>
        </View>
    )
}

const shadowStyles = StyleSheet.create({
    backBtn: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 6,
        elevation: 4,
    },
    bottomPanel: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 12,
    },
    pinContainer: {
        shadowColor: '#4648D4',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
    },
})
