import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { ComponentProps } from 'react'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import Animated, { FadeInRight } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DateTimeField } from '../components/ui/DateTimeField'
import { Input } from '../components/ui/Input'
import { RouteMapView } from '../components/ui/RouteMapView'
import { TopBar } from '../components/ui/TopBar'
import { RouteTracker } from '../components/ui/RouteTracker'
import { typography } from '../constants/typography'
import { usePostRouteStore } from '../store/postRouteStore'
import { cn } from '../utils/cn'
import { formatCurrency } from '../utils/format'
import { estimateFare, haversineDistanceKm } from '../utils/pricing'
import type { RootStackParamList } from '../navigation/types'

type Props = NativeStackScreenProps<RootStackParamList, 'PostRoute'>

const TRANSPORT_MODES: Array<{
    value: string
    icon: ComponentProps<typeof MaterialCommunityIcons>['name']
    hasCapacity: boolean
}> = [
    { value: 'Car', icon: 'car', hasCapacity: true },
    { value: 'Bike', icon: 'motorbike', hasCapacity: true },
    { value: 'Auto', icon: 'rickshaw', hasCapacity: true },
    { value: 'Bus', icon: 'bus', hasCapacity: false },
    { value: 'Train', icon: 'train', hasCapacity: false },
    { value: 'Flight', icon: 'airplane', hasCapacity: false },
]

function parseDraftDate(dateStr: string): Date | null {
    if (!dateStr) return null
    const [year, month, day] = dateStr.split('-').map(Number)
    if (!year || !month || !day) return null
    return new Date(year, month - 1, day)
}

function formatDraftDate(date: Date): string {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

function parseDraftTime(timeStr: string): Date | null {
    if (!timeStr) return null
    const [hours, minutes] = timeStr.split(':').map(Number)
    if (Number.isNaN(hours) || Number.isNaN(minutes)) return null
    const date = new Date()
    date.setHours(hours, minutes, 0, 0)
    return date
}

function formatDraftTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${hours}:${minutes}`
}

function timeOfDayLabel(timeStr: string): string | null {
    if (!timeStr) return null
    const hour = Number(timeStr.split(':')[0])
    if (Number.isNaN(hour)) return null
    if (hour < 12) return 'Morning'
    if (hour < 17) return 'Afternoon'
    return 'Evening'
}

export function PostRouteScreen({ navigation, route }: Props) {
    const { draft, updateDraft, submitDraft, saving, error } = usePostRouteStore()
    const [step, setStep] = useState<1 | 2>(1)

    useEffect(() => {
        const picked = route.params?.pickedLocation
        if (!picked) return

        if (picked.mode === 'origin') {
            updateDraft({
                fromCity: picked.label,
                fromLat: picked.latitude,
                fromLng: picked.longitude,
            })
        } else {
            updateDraft({
                toCity: picked.label,
                toLat: picked.latitude,
                toLng: picked.longitude,
            })
        }
    }, [route.params?.pickedLocation, updateDraft])

    const hasOriginCoords = (draft.fromLat ?? 0) !== 0 || (draft.fromLng ?? 0) !== 0
    const hasDestCoords = (draft.toLat ?? 0) !== 0 || (draft.toLng ?? 0) !== 0
    const hasMapPreview = hasOriginCoords && hasDestCoords

    const distanceKm = hasMapPreview
        ? haversineDistanceKm(
              { latitude: draft.fromLat ?? 0, longitude: draft.fromLng ?? 0 },
              { latitude: draft.toLat ?? 0, longitude: draft.toLng ?? 0 }
          )
        : 0

    useEffect(() => {
        if (!hasMapPreview) return

        const fare = estimateFare(distanceKm, draft.transportMode)
        if (fare !== draft.price) {
            updateDraft({ price: fare })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasMapPreview, distanceKm, draft.transportMode])

    async function handleSubmit() {
        const routeId = await submitDraft()
        if (routeId) {
            navigation.replace('RouteDetail', { routeId })
        }
    }

    function selectTransportMode(mode: (typeof TRANSPORT_MODES)[number]) {
        updateDraft({
            transportMode: mode.value,
            seatsTotal: mode.hasCapacity ? draft.seatsTotal || 2 : 1,
        })
    }

    function handleBack() {
        if (step === 2) {
            setStep(1)
        } else {
            navigation.goBack()
        }
    }

    const showsSeats =
        TRANSPORT_MODES.find((mode) => mode.value === draft.transportMode)?.hasCapacity ?? true

    const formProgress =
        [hasOriginCoords, hasDestCoords, Boolean(draft.departureDate), Boolean(draft.departureTime)].filter(
            Boolean
        ).length / 4

    const canContinue = hasMapPreview && Boolean(draft.departureDate) && Boolean(draft.departureTime)

    const timeOfDay = timeOfDayLabel(draft.departureTime)
    const efficiencyText = hasMapPreview
        ? `${timeOfDay ? `${timeOfDay} d` : 'D'}epartures from ${draft.fromCity.split(',')[0]} to ${draft.toCity.split(',')[0]} typically find travelers within minutes.`
        : 'Pick your route to see live matching insights for your lane.'

    return (
        <SafeAreaView className="flex-1 bg-surface-base">
            <TopBar
                leftSlot={
                    <Ionicons
                        color="#464554"
                        name={step === 2 ? 'arrow-back' : 'close'}
                        onPress={handleBack}
                        size={22}
                    />
                }
                title="movi"
            />

            <ScrollView
                contentContainerClassName="gap-8 px-6 pb-32 pt-6"
                showsVerticalScrollIndicator={false}
            >
                <View className="gap-3">
                    <View className="flex-row items-center gap-2">
                        {[1, 2].map((segment) => (
                            <View
                                className={cn(
                                    'h-1.5 flex-1 rounded-pill',
                                    segment <= step ? 'bg-brand-700' : 'bg-brand-100'
                                )}
                                key={segment}
                            />
                        ))}
                    </View>
                    <Text
                        className={cn(
                            typography.classes.label,
                            'text-xs uppercase tracking-[2px] text-brand-700'
                        )}
                    >
                        Step {step} of 2
                    </Text>
                    <Text
                        className={cn(
                            typography.classes.display,
                            'text-[34px] leading-[40px] text-text-primary'
                        )}
                    >
                        {step === 1 ? 'Route details' : 'Offer details'}
                    </Text>
                    <Text
                        className={cn(
                            typography.classes.bodyMedium,
                            'text-base leading-7 text-text-secondary'
                        )}
                    >
                        {step === 1
                            ? 'Define your departure and arrival points to help travelers and packages find you.'
                            : 'Confirm capacity and a note for whoever books your route.'}
                    </Text>
                </View>

                {step === 1 ? (
                    <Animated.View className="gap-8" entering={FadeInRight.springify()} key="step-1">
                        <View className="gap-4 rounded-[28px] bg-surface-card p-6">
                            <Pressable
                                onPress={() =>
                                    navigation.navigate('MapPicker', {
                                        mode: 'origin',
                                        initialLat: draft.fromLat,
                                        initialLng: draft.fromLng,
                                        initialLabel: draft.fromCity,
                                    })
                                }
                            >
                                <View pointerEvents="none">
                                    <Input
                                        editable={false}
                                        label="From"
                                        leftIcon={
                                            <Ionicons color="#4648D4" name="navigate" size={18} />
                                        }
                                        rightIcon={
                                            <MaterialCommunityIcons
                                                color={hasOriginCoords ? '#16A34A' : '#767586'}
                                                name={hasOriginCoords ? 'check-circle' : 'map-search'}
                                                size={18}
                                            />
                                        }
                                        value={draft.fromCity}
                                        placeholder="Tap to pick on map"
                                    />
                                </View>
                            </Pressable>

                            <Pressable
                                onPress={() =>
                                    navigation.navigate('MapPicker', {
                                        mode: 'destination',
                                        initialLat: draft.toLat,
                                        initialLng: draft.toLng,
                                        initialLabel: draft.toCity,
                                    })
                                }
                            >
                                <View pointerEvents="none">
                                    <Input
                                        editable={false}
                                        label="To"
                                        leftIcon={
                                            <Ionicons
                                                color="#0051D5"
                                                name="location-outline"
                                                size={18}
                                            />
                                        }
                                        rightIcon={
                                            <MaterialCommunityIcons
                                                color={hasDestCoords ? '#16A34A' : '#767586'}
                                                name={hasDestCoords ? 'check-circle' : 'map-search'}
                                                size={18}
                                            />
                                        }
                                        value={draft.toCity}
                                        placeholder="Tap to pick on map"
                                    />
                                </View>
                            </Pressable>
                        </View>

                        {hasMapPreview && (
                            <View className="overflow-hidden rounded-[24px]">
                                <RouteMapView
                                    fromLat={draft.fromLat ?? 0}
                                    fromLng={draft.fromLng ?? 0}
                                    toLat={draft.toLat ?? 0}
                                    toLng={draft.toLng ?? 0}
                                    fromLabel={draft.fromCity}
                                    toLabel={draft.toCity}
                                    height={200}
                                    borderRadius={24}
                                />
                            </View>
                        )}

                        <View className="flex-row gap-4">
                            <View className="flex-1">
                                <DateTimeField
                                    label="Departure Date"
                                    minimumDate={new Date()}
                                    mode="date"
                                    onChange={(date) =>
                                        updateDraft({ departureDate: formatDraftDate(date) })
                                    }
                                    placeholder="Choose a date"
                                    value={parseDraftDate(draft.departureDate)}
                                />
                            </View>
                            <View className="flex-1">
                                <DateTimeField
                                    label="Departure Time"
                                    mode="time"
                                    onChange={(date) =>
                                        updateDraft({ departureTime: formatDraftTime(date) })
                                    }
                                    placeholder="Choose a time"
                                    value={parseDraftTime(draft.departureTime)}
                                />
                            </View>
                        </View>

                        <View className="gap-3">
                            <Text
                                className={cn(
                                    typography.classes.label,
                                    'text-xs uppercase text-text-muted'
                                )}
                            >
                                How are you travelling?
                            </Text>
                            <View className="flex-row flex-wrap gap-2">
                                {TRANSPORT_MODES.map((mode) => {
                                    const selected = draft.transportMode === mode.value
                                    return (
                                        <Pressable
                                            className={cn(
                                                'flex-row items-center gap-2 rounded-pill px-4 py-3',
                                                selected ? 'bg-brand-700' : 'bg-surface-card'
                                            )}
                                            key={mode.value}
                                            onPress={() => selectTransportMode(mode)}
                                        >
                                            <MaterialCommunityIcons
                                                color={selected ? 'white' : '#464554'}
                                                name={mode.icon}
                                                size={16}
                                            />
                                            <Text
                                                className={cn(
                                                    typography.classes.bodyMedium,
                                                    'text-sm',
                                                    selected ? 'text-white' : 'text-text-secondary'
                                                )}
                                            >
                                                {mode.value}
                                            </Text>
                                        </Pressable>
                                    )
                                })}
                            </View>
                        </View>

                        <Card className="gap-4 bg-surface-container">
                            <View className="flex-row items-center gap-3">
                                <View className="h-12 w-12 items-center justify-center rounded-pill bg-surface-card">
                                    <MaterialCommunityIcons
                                        color="#464554"
                                        name="chart-timeline-variant"
                                        size={22}
                                    />
                                </View>
                                <View className="flex-1">
                                    <Text
                                        className={cn(
                                            typography.classes.headline,
                                            'text-lg text-text-primary'
                                        )}
                                    >
                                        Suggested efficiency
                                    </Text>
                                    <Text
                                        className={cn(
                                            typography.classes.bodyMedium,
                                            'mt-1 text-sm leading-6 text-text-secondary'
                                        )}
                                    >
                                        {efficiencyText}
                                    </Text>
                                </View>
                            </View>
                            <RouteTracker progress={formProgress} />
                        </Card>

                        <Button
                            fullWidth
                            disabled={!canContinue}
                            label="Continue to Offer Details"
                            onPress={() => setStep(2)}
                        />
                    </Animated.View>
                ) : (
                    <Animated.View className="gap-8" entering={FadeInRight.springify()} key="step-2">
                        {showsSeats && (
                            <View className="flex-row gap-4">
                                <View className="flex-1">
                                    <Input
                                        keyboardType="numeric"
                                        label="Seats / Package Slots"
                                        onChangeText={(value) =>
                                            updateDraft({
                                                seatsTotal: Number(value.replace(/\D/g, '') || 0),
                                            })
                                        }
                                        value={String(draft.seatsTotal)}
                                    />
                                </View>
                            </View>
                        )}

                        <View className="gap-2">
                            <Text
                                className={cn(
                                    typography.classes.label,
                                    'text-center text-[11px] uppercase tracking-[1.8px] text-text-muted'
                                )}
                            >
                                Fare
                            </Text>
                            <View className="items-center justify-center rounded-[24px] bg-brand-100 px-6 py-6">
                                <Text
                                    className={cn(
                                        typography.classes.display,
                                        'text-3xl text-brand-700'
                                    )}
                                >
                                    {formatCurrency(draft.price)}
                                </Text>
                                <Text
                                    className={cn(
                                        typography.classes.bodyMedium,
                                        'mt-1 text-center text-xs text-brand-900'
                                    )}
                                >
                                    Set automatically from distance & transport, for fair pricing.
                                </Text>
                            </View>
                        </View>

                        <View>
                            <Input
                                label="Description"
                                onChangeText={(value) => updateDraft({ description: value })}
                                placeholder="Short route note"
                                value={draft.description}
                            />
                        </View>

                        {error ? (
                            <Text
                                className={cn(typography.classes.bodyMedium, 'text-sm text-danger-500')}
                            >
                                {error}
                            </Text>
                        ) : null}

                        <Button
                            fullWidth
                            label={saving ? 'Publishing route...' : 'Publish Route'}
                            onPress={handleSubmit}
                        />
                    </Animated.View>
                )}
            </ScrollView>
        </SafeAreaView>
    )
}
