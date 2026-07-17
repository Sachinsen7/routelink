import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'

import { Avatar } from '../../../components/ui/Avatar'
import { Badge } from '../../../components/ui/Badge'
import { Card } from '../../../components/ui/Card'
import { stagger } from '../../../constants/motion'
import { typography } from '../../../constants/typography'
import type { RouteItem } from '../../../types/route'
import { cn } from '../../../utils/cn'
import { formatCompactDate, formatCurrency } from '../../../utils/format'
import { hapticSelection } from '../../../utils/haptics'
import { getUserProfile } from '../../../api/services/user'
import type { UserProfile } from '../../../types/user'

type RouteCardProps = {
    route: RouteItem
    actionLabel?: string
    matchLabel?: string
    index?: number
    onPress?: () => void
}

export function RouteCard({
    route,
    actionLabel = 'Book Space',
    matchLabel = 'Verified route',
    index = 0,
    onPress,
}: RouteCardProps) {
    const [traveler, setTraveler] = useState<UserProfile | null>(null)

    useEffect(() => {
        let cancelled = false

        getUserProfile(route.userId)
            .then((profile) => {
                if (!cancelled) setTraveler(profile)
            })
            .catch(() => {
                if (!cancelled) setTraveler(null)
            })

        return () => {
            cancelled = true
        }
    }, [route.userId])

    const travelerName = traveler?.name ?? 'movi traveler'
    const travelerRating = traveler?.averageRating ?? 0
    const travelerReviews = traveler?.reviewsCount ?? 0

    return (
        <Animated.View entering={FadeInDown.delay(index * stagger.listItem).springify()}>
            <Pressable onPress={onPress} onPressIn={hapticSelection}>
                <Card className="gap-5 rounded-[28px] bg-surface-card p-6">
                    <View className="flex-row items-start justify-between gap-4">
                        <View className="flex-row items-center gap-3">
                            <Avatar name={travelerName} uri={traveler?.avatarUrl} />
                            <View>
                                <Text
                                    className={cn(
                                        typography.classes.headline,
                                        'text-base text-text-primary'
                                    )}
                                >
                                    {travelerName}
                                </Text>
                                <View className="mt-1 flex-row items-center gap-1">
                                    <Ionicons color="#904900" name="star" size={14} />
                                    <Text
                                        className={cn(
                                            typography.classes.bodyMedium,
                                            'text-xs text-text-secondary'
                                        )}
                                    >
                                        {travelerReviews > 0
                                            ? `${travelerRating.toFixed(1)} (${travelerReviews} reviews)`
                                            : 'No reviews yet'}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <Badge label={matchLabel} variant="brand" />
                    </View>

                    <View className="flex-row items-center justify-between gap-4">
                        <View className="flex-1">
                            <Text
                                className={cn(
                                    typography.classes.label,
                                    'text-[10px] uppercase text-text-muted'
                                )}
                            >
                                From
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.headline,
                                    'mt-1 text-lg text-text-primary'
                                )}
                                numberOfLines={2}
                            >
                                {route.fromCity}
                            </Text>
                        </View>

                        <View className="flex-[1.3] items-center gap-1 px-2">
                            <MaterialCommunityIcons
                                color="#4648D4"
                                name="arrow-right-thin"
                                size={20}
                            />
                            <View className="flex-row items-center gap-1">
                                <MaterialCommunityIcons
                                    color="#767586"
                                    name="seat-outline"
                                    size={12}
                                />
                                <Text
                                    className={cn(
                                        typography.classes.bodyMedium,
                                        'text-[11px] text-text-muted'
                                    )}
                                >
                                    {route.seatsAvailable} of {route.seatsTotal} left
                                </Text>
                            </View>
                        </View>

                        <View className="flex-1 items-end">
                            <Text
                                className={cn(
                                    typography.classes.label,
                                    'text-[10px] uppercase text-text-muted'
                                )}
                            >
                                To
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.headline,
                                    'mt-1 text-lg text-text-primary'
                                )}
                                numberOfLines={2}
                            >
                                {route.toCity}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row items-center justify-between rounded-[24px] bg-surface-muted px-4 py-4">
                        <View>
                            <Text
                                className={cn(
                                    typography.classes.label,
                                    'text-[10px] uppercase text-text-muted'
                                )}
                            >
                                Departure
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.bodyMedium,
                                    'mt-1 text-sm text-text-primary'
                                )}
                            >
                                {formatCompactDate(route.departureTime)}
                            </Text>
                        </View>
                        <View className="items-end">
                            <Text
                                className={cn(
                                    typography.classes.label,
                                    'text-[10px] uppercase text-text-muted'
                                )}
                            >
                                Fare
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.display,
                                    'mt-1 text-2xl tracking-[-1px] text-brand-700'
                                )}
                            >
                                {formatCurrency(route.price)}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center gap-2">
                            <Ionicons color="#464554" name="car-outline" size={16} />
                            <Text
                                className={cn(
                                    typography.classes.bodyMedium,
                                    'text-sm text-text-secondary'
                                )}
                            >
                                {route.transportMode}
                            </Text>
                        </View>

                        <Text
                            className={cn(
                                typography.classes.label,
                                'text-xs uppercase text-brand-700'
                            )}
                        >
                            {actionLabel}
                        </Text>
                    </View>
                </Card>
            </Pressable>
        </Animated.View>
    )
}
