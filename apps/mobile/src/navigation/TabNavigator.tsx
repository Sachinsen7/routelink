import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs'
import { useNavigation } from '@react-navigation/native'
import { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import { colors } from '../constants/colors'
import { spring } from '../constants/motion'
import { shadows } from '../constants/shadows'
import { typography } from '../constants/typography'
import { HomeScreen } from '../features/home/screens/HomeScreen'
import { ChatScreen } from '../screens/ChatScreen'
import { DiscoverScreen } from '../screens/DiscoverScreen'
import { ProfileScreen } from '../screens/ProfileScreen'
import { useNotificationsStore } from '../store/notificationsStore'
import { hapticSelection } from '../utils/haptics'
import type { MainTabParamList, RootStackParamList } from './types'

const Tab = createBottomTabNavigator<MainTabParamList>()

function PostPlaceholderScreen() {
    return null
}

function getTabLabel(routeName: keyof MainTabParamList) {
    switch (routeName) {
        case 'Home':
            return 'Home'
        case 'Discover':
            return 'Discover'
        case 'Post':
            return 'Post'
        case 'Chat':
            return 'Chat'
        case 'Profile':
            return 'Profile'
    }
}

function TabIcon({
    routeName,
    color,
    focused,
}: {
    routeName: keyof MainTabParamList
    color: string
    focused: boolean
}) {
    const scale = useSharedValue(1)

    useEffect(() => {
        scale.value = withSpring(focused ? 1.08 : 1, spring.tap)
    }, [focused, scale])

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }))

    const wrapperClassName = focused
        ? 'min-w-[58px] items-center rounded-[18px] bg-brand-100 px-4 py-2'
        : 'min-w-[58px] items-center px-4 py-2'

    return (
        <Animated.View className={wrapperClassName} style={animatedStyle}>
            {routeName === 'Home' && (
                <Ionicons color={color} name={focused ? 'home' : 'home-outline'} size={22} />
            )}
            {routeName === 'Discover' && (
                <Ionicons color={color} name={focused ? 'compass' : 'compass-outline'} size={22} />
            )}
            {routeName === 'Chat' && (
                <MaterialCommunityIcons
                    color={color}
                    name={focused ? 'message-text' : 'message-text-outline'}
                    size={22}
                />
            )}
            {routeName === 'Profile' && (
                <MaterialCommunityIcons
                    color={color}
                    name={focused ? 'account-circle' : 'account-circle-outline'}
                    size={24}
                />
            )}
        </Animated.View>
    )
}

function PostFab() {
    return (
        <View className="items-center justify-center">
            <LinearGradient
                colors={[colors.brand['700'], colors.brand['500']]}
                end={{ x: 1, y: 1 }}
                start={{ x: 0, y: 0 }}
                style={styles.fab}
            >
                <MaterialCommunityIcons color="white" name="plus" size={24} />
            </LinearGradient>
        </View>
    )
}

function TabBarSurface() {
    return (
        <View
            style={{
                flex: 1,
                borderRadius: 24,
                backgroundColor: 'white',
            }}
        />
    )
}

function getTabOptions(routeName: keyof MainTabParamList): BottomTabNavigationOptions {
    return {
        headerShown: false,
        tabBarShowLabel: routeName !== 'Post',
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.brand['700'],
        tabBarInactiveTintColor: colors.text.muted,
        tabBarStyle: {
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 18,
            height: 92,
            paddingTop: 8,
            paddingBottom: 10,
            borderTopWidth: 0,
            borderRadius: 24,
            overflow: 'hidden',
            backgroundColor: 'transparent',
            ...shadows.floating,
        },
        tabBarItemStyle: {
            justifyContent: 'center',
        },
        tabBarBackground: () => <TabBarSurface />,
        tabBarLabel: ({ focused, color }) => (
            <Text
                className={`${typography.classes.bodyMedium} mt-1 text-center text-[11px] ${
                    focused ? 'text-brand-700' : 'text-text-muted'
                }`}
                numberOfLines={1}
                style={{ color }}
            >
                {getTabLabel(routeName)}
            </Text>
        ),
        tabBarIcon:
            routeName === 'Post'
                ? () => <PostFab />
                : ({ focused, color }) => (
                      <TabIcon color={color} focused={focused} routeName={routeName} />
                  ),
    }
}

export function TabNavigator() {
    const navigation = useNavigation()
    const unreadCount = useNotificationsStore(
        (state) => state.items.filter((item) => !item.read).length
    )

    return (
        <Tab.Navigator
            screenListeners={{ tabPress: hapticSelection }}
            screenOptions={({ route }) => getTabOptions(route.name)}
        >
            <Tab.Screen component={HomeScreen} name="Home" />
            <Tab.Screen component={DiscoverScreen} name="Discover" />
            <Tab.Screen
                component={PostPlaceholderScreen}
                listeners={{
                    tabPress: (event) => {
                        event.preventDefault()
                        ;(
                            navigation as unknown as {
                                navigate: (name: keyof RootStackParamList) => void
                            }
                        ).navigate('PostRoute')
                    },
                }}
                name="Post"
            />
            <Tab.Screen
                component={ChatScreen}
                name="Chat"
                options={{
                    tabBarBadge: undefined,
                    tabBarAccessibilityLabel:
                        unreadCount > 0
                            ? `Chat tab, ${unreadCount} unread notifications`
                            : 'Chat tab',
                }}
            />
            <Tab.Screen component={ProfileScreen} name="Profile" />
        </Tab.Navigator>
    )
}

const styles = StyleSheet.create({
    fab: {
        height: 56,
        width: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#4648D4',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
        elevation: 10,
    },
})
