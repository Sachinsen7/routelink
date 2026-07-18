import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useCallback } from 'react'
import { FlatList, RefreshControl, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { Input } from '../../../components/ui/Input'
import { RouteCard } from '../components/RouteCard'
import { colors } from '../../../constants/colors'
import { typography } from '../../../constants/typography'
import { useAuthFlowStore } from '../../../store/authFlowStore'
import { useNotificationsStore } from '../../../store/notificationsStore'
import { useProfileStore } from '../../../store/profileStore'
import { useRoutesStore } from '../../../store/routesStore'
import { cn } from '../../../utils/cn'
import type { RootStackParamList } from '../../../navigation/types'

function timeGreeting() {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
}

export function HomeScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
    const { recommendedRoutes, loadRecommended, loading } = useRoutesStore()
    const loadNotifications = useNotificationsStore((state) => state.loadNotifications)
    const { profile, loadProfile } = useProfileStore()
    const preferredRole = useAuthFlowStore((state) => state.preferredRole)
    const senderFirst = preferredRole === 'sender'

    useFocusEffect(
        useCallback(() => {
            loadRecommended()
            loadNotifications()
            loadProfile()
        }, [loadNotifications, loadProfile, loadRecommended])
    )

    const firstName = profile?.name?.split(' ')[0]

    const postRouteButton = (
        <Button
            className="items-start"
            fullWidth
            icon={
                <MaterialCommunityIcons
                    color={senderFirst ? '#07006C' : 'white'}
                    name="plus-circle-outline"
                    size={18}
                />
            }
            key="post"
            label="Offer a Ride"
            onPress={() => navigation.navigate('PostRoute')}
            variant={senderFirst ? 'secondary' : 'primary'}
        />
    )

    const sendPackageButton = (
        <Button
            className="items-start"
            fullWidth
            icon={
                <MaterialCommunityIcons
                    color={senderFirst ? 'white' : '#07006C'}
                    name="package-variant-closed"
                    size={18}
                />
            }
            key="send"
            label="Send a Package"
            onPress={() => navigation.navigate('MainTabs', { screen: 'Discover' })}
            variant={senderFirst ? 'primary' : 'secondary'}
        />
    )

    return (
        <SafeAreaView className="flex-1 bg-surface-base" edges={['top']}>
            <FlatList
                ListEmptyComponent={
                    loading ? null : (
                        <View className="mx-6 items-center gap-3 rounded-[28px] bg-surface-container px-6 py-10">
                            <MaterialCommunityIcons
                                color={colors.text.muted}
                                name="map-marker-path"
                                size={32}
                            />
                            <Text
                                className={cn(
                                    typography.classes.headline,
                                    'text-base text-text-primary'
                                )}
                            >
                                No routes nearby yet
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.bodyMedium,
                                    'text-center text-sm leading-6 text-text-secondary'
                                )}
                            >
                                Be the first to offer a ride, or check back soon as more travellers
                                post their trips.
                            </Text>
                        </View>
                    )
                }
                ListFooterComponent={<View className="h-32" />}
                ListHeaderComponent={
                    <View className="gap-8 px-6 pb-8 pt-4">
                        <View className="flex-row items-center justify-between">
                            <View>
                                <Text
                                    className={cn(
                                        typography.classes.display,
                                        'text-2xl tracking-[-1px] text-brand-700'
                                    )}
                                >
                                    movi
                                </Text>
                                <Text
                                    className={cn(
                                        typography.classes.bodyMedium,
                                        'mt-1 text-sm text-text-secondary'
                                    )}
                                >
                                    {timeGreeting()}
                                    {firstName ? `, ${firstName}` : ''}
                                </Text>
                            </View>
                            <Ionicons
                                color="#767586"
                                name="notifications-outline"
                                onPress={() => navigation.navigate('Notifications')}
                                size={22}
                            />
                        </View>

                        <Input
                            leftIcon={<Ionicons color="#767586" name="search-outline" size={18} />}
                            onFocus={() => navigation.navigate('MainTabs', { screen: 'Discover' })}
                            placeholder="Where are you shipping to?"
                        />

                        <View className="flex-row gap-4">
                            {senderFirst
                                ? [sendPackageButton, postRouteButton]
                                : [postRouteButton, sendPackageButton]}
                        </View>

                        <View className="gap-2">
                            <Text
                                className={cn(
                                    typography.classes.label,
                                    'text-xs uppercase tracking-[2px] text-brand-700'
                                )}
                            >
                                Recommended
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.display,
                                    'text-[28px] leading-[34px] text-text-primary'
                                )}
                            >
                                AI matched routes
                            </Text>
                        </View>

                        <Card className="gap-3 rounded-[28px] bg-surface-container p-6">
                            <Text
                                className={cn(
                                    typography.classes.label,
                                    'text-xs uppercase tracking-[2px] text-text-muted'
                                )}
                            >
                                Route pulse
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.display,
                                    'text-[28px] leading-[34px] text-text-primary'
                                )}
                            >
                                Travelers are moving along your fastest lanes right now.
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.bodyMedium,
                                    'text-base leading-7 text-text-secondary'
                                )}
                            >
                                Match with verified carriers for same-day or next-day deliveries
                                across major city pairs.
                            </Text>
                        </Card>
                    </View>
                }
                data={recommendedRoutes}
                keyExtractor={(item) => item.id}
                refreshControl={
                    <RefreshControl
                        colors={[colors.brand['700']]}
                        onRefresh={loadRecommended}
                        refreshing={loading}
                        tintColor={colors.brand['700']}
                    />
                }
                renderItem={({ item, index }) => (
                    <View className="mb-4 px-6">
                        <RouteCard
                            actionLabel="View details"
                            index={index}
                            matchLabel="AI match"
                            onPress={() => navigation.navigate('RouteDetail', { routeId: item.id })}
                            route={item}
                        />
                    </View>
                )}
                showsVerticalScrollIndicator={false}
            />
        </SafeAreaView>
    )
}
