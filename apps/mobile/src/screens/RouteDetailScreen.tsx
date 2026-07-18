import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useEffect, useState } from 'react'
import { Image, ScrollView, Share, Text, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { RouteMapView } from '../components/ui/RouteMapView'
import { RouteTracker } from '../components/ui/RouteTracker'
import { TopBar } from '../components/ui/TopBar'
import { media } from '../constants/media'
import { typography } from '../constants/typography'
import { useChatStore } from '../store/chatStore'
import { useRoutesStore } from '../store/routesStore'
import { useSessionStore } from '../store/sessionStore'
import { cn } from '../utils/cn'
import { formatCompactDate, formatCurrency } from '../utils/format'
import { haversineDistanceKm } from '../utils/pricing'
import { getUserProfile } from '../api/services/user'
import type { UserProfile } from '../types/user'
import type { RootStackParamList } from '../navigation/types'

type Props = NativeStackScreenProps<RootStackParamList, 'RouteDetail'>

export function RouteDetailScreen({ navigation, route }: Props) {
    const { selectedRoute, loadRouteDetail, requestSpace, requesting } = useRoutesStore()
    const ensureRoom = useChatStore((state) => state.ensureRoom)
    const requesterId = useSessionStore((state) => state.userId)
    const [traveler, setTraveler] = useState<UserProfile | null>(null)
    const insets = useSafeAreaInsets()

    useEffect(() => {
        loadRouteDetail(route.params.routeId)
    }, [loadRouteDetail, route.params.routeId])

    useEffect(() => {
        if (!selectedRoute) return

        let cancelled = false

        getUserProfile(selectedRoute.userId)
            .then((profile) => {
                if (!cancelled) setTraveler(profile)
            })
            .catch(() => {
                if (!cancelled) setTraveler(null)
            })

        return () => {
            cancelled = true
        }
    }, [selectedRoute])

    if (!selectedRoute) {
        return (
            <SafeAreaView className="flex-1 bg-surface-base">
                <TopBar
                    leftSlot={
                        <Ionicons
                            color="#464554"
                            name="arrow-back"
                            onPress={() => navigation.goBack()}
                            size={22}
                        />
                    }
                    title="Route details"
                />
                <View className="flex-1 items-center justify-center">
                    <Text
                        className={cn(typography.classes.bodyMedium, 'text-sm text-text-secondary')}
                    >
                        Loading route details...
                    </Text>
                </View>
            </SafeAreaView>
        )
    }

    const routeDetail = selectedRoute
    const travelerName = traveler?.name ?? 'movi traveler'
    const travelerBio = traveler?.bio ?? 'This traveler has not added a bio yet.'
    const travelerRating = traveler?.averageRating ?? 0
    const travelerReviews = traveler?.reviewsCount ?? 0
    const travelerTrustScore = traveler?.trustScore ?? 0
    const distanceKm = Math.round(
        haversineDistanceKm(
            { latitude: routeDetail.fromLat, longitude: routeDetail.fromLng },
            { latitude: routeDetail.toLat, longitude: routeDetail.toLng }
        )
    )

    async function handleRequest(type: 'RIDE' | 'PACKAGE') {
        const routeRequestId = await requestSpace({
            routeId: routeDetail.id,
            type,
            message:
                type === 'PACKAGE'
                    ? 'Requesting delivery space for a package.'
                    : 'Requesting a seat on this route.',
            seatsRequested: type === 'RIDE' ? 1 : undefined,
            packageSizeKg: type === 'PACKAGE' ? 2 : undefined,
        })

        if (!routeRequestId || !requesterId) {
            return
        }

        await ensureRoom({
            routeId: routeDetail.id,
            routeRequestId,
            participantUserIds: [routeDetail.userId, requesterId],
            partnerName: travelerName,
            partnerSubtitle: `${routeDetail.toCity} traveler`,
        })

        navigation.navigate('Payment', {
            routeRequestId,
            amount: routeDetail.price,
            routeLabel: `${routeDetail.fromCity} -> ${routeDetail.toCity}`,
        })
    }

    async function handleShare() {
        await Share.share({
            message: `${travelerName} is travelling from ${routeDetail.fromCity} to ${routeDetail.toCity} on ${formatCompactDate(routeDetail.departureTime)} via movi. Fare: ${formatCurrency(routeDetail.price)}.`,
        })
    }

    const hasCoords = routeDetail.fromLat !== 0 || routeDetail.toLat !== 0
    const scrollBottomPadding = (hasCoords ? 210 : 140) + insets.bottom

    return (
        <SafeAreaView className="flex-1 bg-surface-base">
            <TopBar
                leftSlot={
                    <Ionicons
                        color="#464554"
                        name="arrow-back"
                        onPress={() => navigation.goBack()}
                        size={22}
                    />
                }
                rightSlot={
                    <View className="flex-row gap-2">
                        <Ionicons color="#767586" name="share-outline" onPress={handleShare} size={20} />
                        <Ionicons
                            color="#767586"
                            name="notifications-outline"
                            onPress={() => navigation.navigate('Notifications')}
                            size={20}
                        />
                    </View>
                }
                title="movi"
            />

            <ScrollView
                contentContainerClassName="gap-6 px-4 pt-4"
                contentContainerStyle={{ paddingBottom: scrollBottomPadding }}
                showsVerticalScrollIndicator={false}
            >
                <RouteMapView
                    fromLat={routeDetail.fromLat}
                    fromLng={routeDetail.fromLng}
                    toLat={routeDetail.toLat}
                    toLng={routeDetail.toLng}
                    fromLabel={routeDetail.fromCity}
                    toLabel={routeDetail.toCity}
                    height={288}
                    borderRadius={24}
                />

                <Card className="gap-6 bg-surface-card p-6">
                    <View className="flex-row items-center justify-between">
                        <View>
                            <Text
                                className={cn(
                                    typography.classes.bodyMedium,
                                    'text-sm text-text-secondary'
                                )}
                            >
                                Scheduled departure
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.display,
                                    'mt-2 text-[28px] leading-[34px] text-text-primary'
                                )}
                            >
                                {formatCompactDate(routeDetail.departureTime)}
                            </Text>
                        </View>
                        <Badge label={routeDetail.transportMode} variant="secondary" />
                    </View>

                    <View className="gap-4">
                        <View className="flex-row items-start justify-between gap-4">
                            <View className="flex-1">
                                <Text
                                    className={cn(
                                        typography.classes.label,
                                        'text-xs uppercase text-brand-700'
                                    )}
                                >
                                    From
                                </Text>
                                <Text
                                    className={cn(
                                        typography.classes.headline,
                                        'mt-1 text-xl text-text-primary'
                                    )}
                                    numberOfLines={2}
                                >
                                    {routeDetail.fromCity}
                                </Text>
                            </View>
                            <View className="flex-1 items-end">
                                <Text
                                    className={cn(
                                        typography.classes.label,
                                        'text-xs uppercase text-text-muted'
                                    )}
                                >
                                    To
                                </Text>
                                <Text
                                    className={cn(
                                        typography.classes.headline,
                                        'mt-1 text-xl text-text-primary text-right'
                                    )}
                                    numberOfLines={2}
                                >
                                    {routeDetail.toCity}
                                </Text>
                            </View>
                        </View>

                        <RouteTracker
                            progress={
                                1 - routeDetail.seatsAvailable / Math.max(routeDetail.seatsTotal, 1)
                            }
                        />

                        <View className="flex-row gap-3">
                            <Card className="flex-1 bg-surface-muted p-4">
                                <Text
                                    className={cn(
                                        typography.classes.label,
                                        'text-[10px] uppercase text-text-muted'
                                    )}
                                >
                                    Distance
                                </Text>
                                <Text
                                    className={cn(
                                        typography.classes.headline,
                                        'mt-2 text-lg text-text-primary'
                                    )}
                                >
                                    {distanceKm} KM
                                </Text>
                            </Card>
                            <Card className="flex-1 bg-surface-muted p-4">
                                <Text
                                    className={cn(
                                        typography.classes.label,
                                        'text-[10px] uppercase text-text-muted'
                                    )}
                                >
                                    Seats left
                                </Text>
                                <Text
                                    className={cn(
                                        typography.classes.headline,
                                        'mt-2 text-lg text-text-primary'
                                    )}
                                >
                                    {routeDetail.seatsAvailable}
                                </Text>
                            </Card>
                        </View>
                    </View>
                </Card>

                <Card className="gap-5 bg-surface-card p-6">
                    <View className="flex-row gap-4">
                        <Image
                            className="h-32 w-24 rounded-[20px]"
                            source={{ uri: traveler?.avatarUrl || media.traveler }}
                        />
                        <View className="flex-1 gap-2">
                            <Text
                                className={cn(
                                    typography.classes.display,
                                    'text-[28px] text-text-primary'
                                )}
                            >
                                {travelerName}
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.bodyMedium,
                                    'text-sm leading-6 text-text-secondary'
                                )}
                            >
                                {travelerBio}
                            </Text>
                            <Badge
                                label={
                                    travelerReviews > 0
                                        ? `Rating ${travelerRating.toFixed(1)} (${travelerReviews})`
                                        : 'No reviews yet'
                                }
                                variant="warning"
                            />
                        </View>
                    </View>

                    <View className="flex-row flex-wrap gap-2">
                        <Badge label="Phone verified" variant="brand" />
                        {travelerTrustScore >= 70 && <Badge label="ID verified" variant="secondary" />}
                        {travelerTrustScore >= 90 && <Badge label="Trusted carrier" variant="success" />}
                    </View>
                </Card>
            </ScrollView>

            <View
                className="absolute bottom-0 left-0 right-0 border-t border-stroke-muted bg-white px-4 pt-4"
                style={{ paddingBottom: insets.bottom + 16 }}
            >
                <View className="flex-row items-center justify-between gap-4">
                    <View>
                        <Text
                            className={cn(
                                typography.classes.label,
                                'text-xs uppercase text-text-muted'
                            )}
                        >
                            Estimated fare
                        </Text>
                        <Text
                            className={cn(
                                typography.classes.display,
                                'mt-1 text-[28px] text-text-primary'
                            )}
                        >
                            {formatCurrency(routeDetail.price)}
                        </Text>
                    </View>
                    <View className="flex-1 flex-row gap-3">
                        <Button
                            fullWidth
                            label={requesting ? 'Requesting...' : 'Send Package'}
                            onPress={() => handleRequest('PACKAGE')}
                            variant="secondary"
                        />
                        <Button
                            fullWidth
                            label={requesting ? 'Requesting...' : 'Request Ride'}
                            onPress={() => handleRequest('RIDE')}
                        />
                    </View>
                </View>

                {hasCoords && (
                    <View className="mt-3">
                        <Button
                            fullWidth
                            icon={
                                <MaterialCommunityIcons
                                    color="white"
                                    name="navigation"
                                    size={18}
                                />
                            }
                            label="Navigate This Route"
                            onPress={() =>
                                navigation.navigate('Navigation', {
                                    routeId: routeDetail.id,
                                    originLat: routeDetail.fromLat,
                                    originLng: routeDetail.fromLng,
                                    destLat: routeDetail.toLat,
                                    destLng: routeDetail.toLng,
                                    originLabel: routeDetail.fromCity,
                                    destLabel: routeDetail.toCity,
                                })
                            }
                        />
                    </View>
                )}
            </View>
        </SafeAreaView>
    )
}
