import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { CommonActions } from '@react-navigation/native'
import { BlurView } from 'expo-blur'
import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors } from '../constants/colors'
import { spring } from '../constants/motion'
import { typography } from '../constants/typography'
import { HomeScreen } from '../features/home/screens/HomeScreen'
import { ChatScreen } from '../screens/ChatScreen'
import { DiscoverScreen } from '../screens/DiscoverScreen'
import { ProfileScreen } from '../screens/ProfileScreen'
import { useNotificationsStore } from '../store/notificationsStore'
import { cn } from '../utils/cn'
import { hapticSelection } from '../utils/haptics'
import type { MainTabParamList } from './types'

const Tab = createBottomTabNavigator<MainTabParamList>()

function PostPlaceholderScreen() {
    return null
}

const TAB_ORDER: Array<keyof MainTabParamList> = ['Home', 'Discover', 'Post', 'Chat', 'Profile']

const TAB_LABELS: Record<keyof MainTabParamList, string> = {
    Home: 'Home',
    Discover: 'Discover',
    Post: 'Post',
    Chat: 'Chat',
    Profile: 'Profile',
}

function TabGlyph({
    routeName,
    color,
    size,
    focused,
}: {
    routeName: keyof MainTabParamList
    color: string
    size: number
    focused: boolean
}) {
    switch (routeName) {
        case 'Home':
            return <Ionicons color={color} name={focused ? 'home' : 'home-outline'} size={size} />
        case 'Discover':
            return (
                <Ionicons color={color} name={focused ? 'compass' : 'compass-outline'} size={size} />
            )
        case 'Post':
            return (
                <MaterialCommunityIcons
                    color={color}
                    name={focused ? 'plus-circle' : 'plus-circle-outline'}
                    size={size}
                />
            )
        case 'Chat':
            return (
                <MaterialCommunityIcons
                    color={color}
                    name={focused ? 'message-text' : 'message-text-outline'}
                    size={size}
                />
            )
        case 'Profile':
            return (
                <MaterialCommunityIcons
                    color={color}
                    name={focused ? 'account-circle' : 'account-circle-outline'}
                    size={size + 2}
                />
            )
    }
}

function TabButton({
    routeName,
    focused,
    badge,
    onPress,
}: {
    routeName: keyof MainTabParamList
    focused: boolean
    badge?: number
    onPress: () => void
}) {
    const glow = useSharedValue(0)
    const iconScale = useSharedValue(1)

    useEffect(() => {
        glow.value = withSpring(focused ? 1 : 0, spring.tap)
        iconScale.value = withSpring(focused ? 1.06 : 1, spring.tap)
    }, [focused, glow, iconScale])

    const glowStyle = useAnimatedStyle(() => ({
        opacity: glow.value,
        transform: [{ scale: 0.7 + glow.value * 0.3 }],
    }))

    const iconStyle = useAnimatedStyle(() => ({
        transform: [{ scale: iconScale.value }],
    }))

    const color = focused ? colors.brand['700'] : colors.text.muted

    return (
        <Pressable
            accessibilityLabel={
                badge && badge > 0
                    ? `${TAB_LABELS[routeName]} tab, ${badge} unread`
                    : `${TAB_LABELS[routeName]} tab`
            }
            className="flex-1 items-center justify-center gap-2 py-2"
            onPress={onPress}
        >
            <View className="h-11 w-11 items-center justify-center">
                <Animated.View
                    className="absolute h-11 w-11 rounded-full bg-brand-100"
                    style={glowStyle}
                />
                <Animated.View style={iconStyle}>
                    <TabGlyph color={color} focused={focused} routeName={routeName} size={24} />
                </Animated.View>
                {badge && badge > 0 ? (
                    <View className="absolute -right-1 -top-1 h-4 w-4 items-center justify-center rounded-full bg-danger-500">
                        <Text className="font-manrope-bold text-[9px] text-white">
                            {badge > 9 ? '9+' : badge}
                        </Text>
                    </View>
                ) : null}
            </View>
            <Text
                className={cn(
                    typography.classes.bodyMedium,
                    'text-[11px]',
                    focused ? 'text-brand-700' : 'text-text-muted'
                )}
                numberOfLines={1}
            >
                {TAB_LABELS[routeName]}
            </Text>
        </Pressable>
    )
}

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
    const insets = useSafeAreaInsets()
    const unreadCount = useNotificationsStore(
        (notificationState) => notificationState.items.filter((item) => !item.read).length
    )

    const focusedRouteName = state.routes[state.index]?.name

    function handlePress(routeName: keyof MainTabParamList) {
        hapticSelection()

        if (routeName === 'Post') {
            navigation.dispatch(CommonActions.navigate({ name: 'PostRoute' } as never))
            return
        }

        if (focusedRouteName !== routeName) {
            navigation.navigate(routeName)
        }
    }

    return (
        <View
            className="absolute left-3 right-3 overflow-hidden rounded-[28px]"
            style={[styles.bar, { bottom: Math.max(16, insets.bottom + 8) }]}
        >
            <BlurView intensity={40} style={StyleSheet.absoluteFillObject} tint="light" />
            <View className="absolute inset-0 bg-white/80" />
            <View className="flex-row items-center">
                {TAB_ORDER.map((routeName) => (
                    <TabButton
                        badge={routeName === 'Chat' ? unreadCount : undefined}
                        focused={focusedRouteName === routeName}
                        key={routeName}
                        onPress={() => handlePress(routeName)}
                        routeName={routeName}
                    />
                ))}
            </View>
        </View>
    )
}

export function TabNavigator() {
    return (
        <Tab.Navigator
            screenOptions={{ headerShown: false }}
            tabBar={(props) => <CustomTabBar {...props} />}
        >
            <Tab.Screen component={HomeScreen} name="Home" />
            <Tab.Screen component={DiscoverScreen} name="Discover" />
            <Tab.Screen component={PostPlaceholderScreen} name="Post" />
            <Tab.Screen component={ChatScreen} name="Chat" />
            <Tab.Screen component={ProfileScreen} name="Profile" />
        </Tab.Navigator>
    )
}

const styles = StyleSheet.create({
    bar: {
        height: 86,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.12,
        shadowRadius: 28,
        elevation: 12,
    },
})
