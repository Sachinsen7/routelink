import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, View } from 'react-native'
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '../components/ui/Button'
import { BottomSheetModal } from '../components/ui/BottomSheetModal'
import { buildDateOptions, dateOptionLabel, sameDay } from '../components/ui/DateTimeField'
import { Input } from '../components/ui/Input'
import { TopBar } from '../components/ui/TopBar'
import { RouteCard } from '../features/home/components/RouteCard'
import { colors } from '../constants/colors'
import { spring } from '../constants/motion'
import { TRANSPORT_MODES } from '../constants/transport'
import { typography } from '../constants/typography'
import { useRoutesStore } from '../store/routesStore'
import type { SearchRoutesParams } from '../api/services/routes'
import { cn } from '../utils/cn'
import { formatCurrency } from '../utils/format'
import { hapticSelection } from '../utils/haptics'
import type { RootStackParamList } from '../navigation/types'

function buildPriceRanges(): Array<{ label: string; min?: number; max?: number }> {
    return [
        { label: 'Any price' },
        { label: `Under ${formatCurrency(500)}`, max: 500 },
        { label: `${formatCurrency(500)} - ${formatCurrency(1000)}`, min: 500, max: 1000 },
        { label: `${formatCurrency(1000)} - ${formatCurrency(2000)}`, min: 1000, max: 2000 },
        { label: `${formatCurrency(2000)}+`, min: 2000 },
    ]
}

function FilterChip({
    icon,
    label,
    active,
    onPress,
}: {
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name']
    label: string
    active: boolean
    onPress: () => void
}) {
    const scale = useSharedValue(1)
    const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))

    return (
        <Animated.View style={animatedStyle}>
            <Pressable
                className={cn(
                    'flex-row items-center gap-2 rounded-pill px-5 py-3',
                    active ? 'bg-brand-700' : 'bg-surface-high'
                )}
                onPress={onPress}
                onPressIn={() => {
                    scale.value = withSpring(0.95, spring.tap)
                    hapticSelection()
                }}
                onPressOut={() => {
                    scale.value = withSpring(1, spring.tap)
                }}
            >
                <MaterialCommunityIcons color={active ? 'white' : '#464554'} name={icon} size={16} />
                <Text
                    className={cn(
                        typography.classes.bodyMedium,
                        'text-sm',
                        active ? 'text-white' : 'text-text-primary'
                    )}
                    numberOfLines={1}
                >
                    {label}
                </Text>
            </Pressable>
        </Animated.View>
    )
}

function SheetOption({
    label,
    selected,
    onPress,
}: {
    label: string
    selected: boolean
    onPress: () => void
}) {
    return (
        <Pressable
            className={cn(
                'mx-2 mb-2 flex-row items-center justify-between rounded-[16px] px-4 py-4',
                selected ? 'bg-brand-100' : 'bg-transparent'
            )}
            onPress={onPress}
        >
            <Text
                className={cn(
                    typography.classes.bodyMedium,
                    'text-base',
                    selected ? 'text-brand-700' : 'text-text-primary'
                )}
            >
                {label}
            </Text>
            {selected && <Ionicons color="#4648D4" name="checkmark-circle" size={20} />}
        </Pressable>
    )
}

export function DiscoverScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
    const [query, setQuery] = useState('')
    const [filters, setFilters] = useState<SearchRoutesParams>({})
    const [selectedDate, setSelectedDate] = useState<Date | null>(null)
    const [fromToOpen, setFromToOpen] = useState(false)
    const [dateOpen, setDateOpen] = useState(false)
    const [transportOpen, setTransportOpen] = useState(false)
    const [priceOpen, setPriceOpen] = useState(false)
    const [draftFromCity, setDraftFromCity] = useState('')
    const [draftToCity, setDraftToCity] = useState('')
    const { discoverRoutes, searchDiscover, loading } = useRoutesStore()
    const priceRanges = buildPriceRanges()

    useFocusEffect(
        useCallback(() => {
            searchDiscover(filters)
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [])
    )

    useEffect(() => {
        setDraftFromCity(filters.fromCity ?? '')
        setDraftToCity(filters.toCity ?? '')
    }, [filters.fromCity, filters.toCity])

    useEffect(() => {
        const handle = setTimeout(() => {
            if (query !== (filters.toCity ?? '')) {
                applyFilters({ toCity: query || undefined })
            }
        }, 400)

        return () => clearTimeout(handle)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query])

    function applyFilters(patch: SearchRoutesParams) {
        const next = { ...filters, ...patch }
        setFilters(next)
        searchDiscover(next)
    }

    const dateOptions = buildDateOptions(new Date())
    const activeFilterCount = Object.values(filters).filter((value) => value !== undefined).length

    return (
        <SafeAreaView className="flex-1 bg-surface-base" edges={['top']}>
            <TopBar
                brand
                rightSlot={
                    <Ionicons
                        color="#767586"
                        name="notifications-outline"
                        onPress={() => navigation.navigate('Notifications')}
                        size={22}
                    />
                }
                title="movi"
            />

            <FlatList
                ListFooterComponent={<View className="h-32" />}
                ListHeaderComponent={
                    <View className="gap-6 px-6 pb-8 pt-4">
                        <Text
                            className={cn(
                                typography.classes.display,
                                'text-[34px] leading-[40px] text-text-primary'
                            )}
                        >
                            Discover
                        </Text>

                        <View className="flex-row items-center gap-3 rounded-[28px] bg-surface-card p-2">
                            <View className="flex-1">
                                <Input
                                    containerClassName="bg-transparent"
                                    leftIcon={
                                        <Ionicons color="#767586" name="search-outline" size={18} />
                                    }
                                    onChangeText={setQuery}
                                    onSubmitEditing={() =>
                                        applyFilters({ toCity: query || undefined })
                                    }
                                    placeholder="Where are you shipping to?"
                                    value={query}
                                />
                            </View>
                            <Button
                                label="Search"
                                onPress={() => applyFilters({ toCity: query || undefined })}
                            />
                        </View>

                        <ScrollView
                            contentContainerClassName="gap-3"
                            horizontal
                            showsHorizontalScrollIndicator={false}
                        >
                            <FilterChip
                                active={Boolean(filters.fromCity || filters.toCity)}
                                icon="map-marker-path"
                                label={
                                    filters.fromCity || filters.toCity
                                        ? `${filters.fromCity || 'Anywhere'} to ${filters.toCity || 'Anywhere'}`
                                        : 'From / To'
                                }
                                onPress={() => setFromToOpen(true)}
                            />
                            <FilterChip
                                active={Boolean(selectedDate)}
                                icon="calendar-month-outline"
                                label={selectedDate ? dateOptionLabel(selectedDate) : 'Date'}
                                onPress={() => setDateOpen(true)}
                            />
                            <FilterChip
                                active={Boolean(filters.transportMode)}
                                icon="car-estate"
                                label={filters.transportMode || 'Transport Type'}
                                onPress={() => setTransportOpen(true)}
                            />
                            <FilterChip
                                active={
                                    filters.minPrice !== undefined || filters.maxPrice !== undefined
                                }
                                icon="cash-multiple"
                                label={
                                    priceRanges.find(
                                        (range) =>
                                            range.min === filters.minPrice &&
                                            range.max === filters.maxPrice
                                    )?.label ?? 'Price Range'
                                }
                                onPress={() => setPriceOpen(true)}
                            />
                            {activeFilterCount > 0 && (
                                <FilterChip
                                    active={false}
                                    icon="close-circle-outline"
                                    label="Clear"
                                    onPress={() => {
                                        setFilters({})
                                        setSelectedDate(null)
                                        setQuery('')
                                        searchDiscover({})
                                    }}
                                />
                            )}
                        </ScrollView>

                        <View className="flex-row items-end justify-between">
                            <View className="flex-row items-center gap-2">
                                <Text
                                    className={cn(
                                        typography.classes.headline,
                                        'text-xl text-text-primary'
                                    )}
                                >
                                    Verified routes nearby
                                </Text>
                                {loading && (
                                    <ActivityIndicator color={colors.brand['700']} size="small" />
                                )}
                            </View>
                            {!loading && (
                                <Animated.Text
                                    className={cn(
                                        typography.classes.label,
                                        'text-xs uppercase text-brand-700'
                                    )}
                                    entering={FadeIn}
                                    key={discoverRoutes.length}
                                >
                                    {discoverRoutes.length} live
                                </Animated.Text>
                            )}
                        </View>

                        {!loading && discoverRoutes.length === 0 ? (
                            <View className="items-center gap-3 rounded-[28px] bg-surface-container px-6 py-10">
                                <MaterialCommunityIcons
                                    color="#767586"
                                    name="map-search-outline"
                                    size={32}
                                />
                                <Text
                                    className={cn(
                                        typography.classes.headline,
                                        'text-base text-text-primary'
                                    )}
                                >
                                    No routes match yet
                                </Text>
                                <Text
                                    className={cn(
                                        typography.classes.bodyMedium,
                                        'text-center text-sm leading-6 text-text-secondary'
                                    )}
                                >
                                    Try widening your filters or check back soon as more travellers
                                    post routes.
                                </Text>
                            </View>
                        ) : null}
                    </View>
                }
                data={discoverRoutes}
                keyExtractor={(item) => item.id}
                renderItem={({ item, index }) => (
                    <View className="mb-6 px-6">
                        <RouteCard
                            actionLabel="Book Space"
                            index={index}
                            matchLabel="Verified"
                            onPress={() => navigation.navigate('RouteDetail', { routeId: item.id })}
                            route={item}
                        />
                    </View>
                )}
                showsVerticalScrollIndicator={false}
            />

            <BottomSheetModal onClose={() => setFromToOpen(false)} title="Route" visible={fromToOpen}>
                <View className="gap-4 px-6 pb-8 pt-2">
                    <Input
                        label="From"
                        onChangeText={setDraftFromCity}
                        placeholder="Any origin city"
                        value={draftFromCity}
                    />
                    <Input
                        label="To"
                        onChangeText={setDraftToCity}
                        placeholder="Any destination city"
                        value={draftToCity}
                    />
                    <Button
                        fullWidth
                        label="Apply"
                        onPress={() => {
                            setQuery(draftToCity)
                            applyFilters({
                                fromCity: draftFromCity || undefined,
                                toCity: draftToCity || undefined,
                            })
                            setFromToOpen(false)
                        }}
                    />
                </View>
            </BottomSheetModal>

            <BottomSheetModal onClose={() => setDateOpen(false)} title="Departure date" visible={dateOpen}>
                <ScrollView className="px-4 py-2">
                    <SheetOption
                        label="Any date"
                        onPress={() => {
                            hapticSelection()
                            setSelectedDate(null)
                            applyFilters({ departureAfter: undefined, departureBefore: undefined })
                            setDateOpen(false)
                        }}
                        selected={!selectedDate}
                    />
                    {dateOptions.map((date) => (
                        <SheetOption
                            key={date.toISOString()}
                            label={dateOptionLabel(date)}
                            onPress={() => {
                                hapticSelection()
                                setSelectedDate(date)
                                const start = new Date(date)
                                start.setHours(0, 0, 0, 0)
                                const end = new Date(date)
                                end.setHours(23, 59, 59, 999)
                                applyFilters({
                                    departureAfter: start.toISOString(),
                                    departureBefore: end.toISOString(),
                                })
                                setDateOpen(false)
                            }}
                            selected={Boolean(selectedDate && sameDay(date, selectedDate))}
                        />
                    ))}
                </ScrollView>
            </BottomSheetModal>

            <BottomSheetModal
                onClose={() => setTransportOpen(false)}
                title="Transport type"
                visible={transportOpen}
            >
                <View className="flex-row flex-wrap gap-2 px-6 pb-8 pt-2">
                    <FilterChip
                        active={!filters.transportMode}
                        icon="filter-variant"
                        label="Any"
                        onPress={() => {
                            applyFilters({ transportMode: undefined })
                            setTransportOpen(false)
                        }}
                    />
                    {TRANSPORT_MODES.map((mode) => (
                        <FilterChip
                            active={filters.transportMode === mode.value}
                            icon={mode.icon}
                            key={mode.value}
                            label={mode.value}
                            onPress={() => {
                                applyFilters({ transportMode: mode.value })
                                setTransportOpen(false)
                            }}
                        />
                    ))}
                </View>
            </BottomSheetModal>

            <BottomSheetModal onClose={() => setPriceOpen(false)} title="Price range" visible={priceOpen}>
                <ScrollView className="px-4 py-2">
                    {priceRanges.map((range) => (
                        <SheetOption
                            key={range.label}
                            label={range.label}
                            onPress={() => {
                                hapticSelection()
                                applyFilters({ minPrice: range.min, maxPrice: range.max })
                                setPriceOpen(false)
                            }}
                            selected={
                                range.min === filters.minPrice && range.max === filters.maxPrice
                            }
                        />
                    ))}
                </ScrollView>
            </BottomSheetModal>
        </SafeAreaView>
    )
}
