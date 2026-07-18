import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useCallback, useEffect, useState } from 'react'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Avatar } from '../components/ui/Avatar'
import { TopBar } from '../components/ui/TopBar'
import { colors } from '../constants/colors'
import { typography } from '../constants/typography'
import { useChatStore } from '../store/chatStore'
import { useSessionStore } from '../store/sessionStore'
import { getUserProfile } from '../api/services/user'
import type { ChatRoomSummary } from '../types/chat'
import type { UserProfile } from '../types/user'
import { cn } from '../utils/cn'
import { formatTimeAgo } from '../utils/format'
import type { RootStackParamList } from '../navigation/types'

function ChatRoomRow({
    room,
    onPress,
}: {
    room: ChatRoomSummary
    onPress: (partnerName: string) => void
}) {
    const [partner, setPartner] = useState<UserProfile | null>(null)
    const myUserId = useSessionStore((state) => state.userId)

    useEffect(() => {
        if (!room.otherUserId) return
        let cancelled = false

        getUserProfile(room.otherUserId)
            .then((profile) => {
                if (!cancelled) setPartner(profile)
            })
            .catch(() => {
                if (!cancelled) setPartner(null)
            })

        return () => {
            cancelled = true
        }
    }, [room.otherUserId])

    const partnerName = partner?.name ?? 'movi traveler'
    const lastMessagePreview = room.lastMessage
        ? room.lastMessage.senderId === myUserId
            ? `You: ${room.lastMessage.content}`
            : room.lastMessage.content
        : 'Say hello to get started'

    return (
        <Pressable
            className="flex-row items-center gap-3 rounded-[24px] bg-surface-card px-4 py-3"
            onPress={() => onPress(partnerName)}
        >
            <Avatar name={partnerName} uri={partner?.avatarUrl} />
            <View className="flex-1">
                <Text
                    className={cn(typography.classes.headline, 'text-sm text-text-primary')}
                    numberOfLines={1}
                >
                    {partnerName}
                </Text>
                <Text
                    className={cn(typography.classes.bodyMedium, 'text-xs text-text-secondary')}
                    numberOfLines={1}
                >
                    {lastMessagePreview}
                </Text>
            </View>
            <Text className={cn(typography.classes.bodyMedium, 'text-[10px] text-text-muted')}>
                {formatTimeAgo(room.updatedAt)}
            </Text>
        </Pressable>
    )
}

export function ChatListScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
    const { rooms, roomsLoading, loadRooms } = useChatStore()

    useFocusEffect(
        useCallback(() => {
            loadRooms()
        }, [loadRooms])
    )

    return (
        <SafeAreaView className="flex-1 bg-surface-base" edges={['top']}>
            <TopBar brand title="movi" />

            <FlatList
                ListEmptyComponent={
                    roomsLoading ? null : (
                        <View className="mx-6 mt-16 items-center gap-3 rounded-[28px] bg-surface-container px-6 py-10">
                            <MaterialCommunityIcons
                                color={colors.text.muted}
                                name="message-text-outline"
                                size={32}
                            />
                            <Text
                                className={cn(
                                    typography.classes.headline,
                                    'text-base text-text-primary'
                                )}
                            >
                                No conversations yet
                            </Text>
                            <Text
                                className={cn(
                                    typography.classes.bodyMedium,
                                    'text-center text-sm leading-6 text-text-secondary'
                                )}
                            >
                                Accept a route request or open a route detail page to start
                                chatting with a verified traveler.
                            </Text>
                        </View>
                    )
                }
                contentContainerClassName="gap-3 px-6 pb-32 pt-2"
                data={rooms}
                keyExtractor={(item) => item.roomId}
                refreshControl={
                    <RefreshControl
                        colors={[colors.brand['700']]}
                        onRefresh={loadRooms}
                        refreshing={roomsLoading}
                        tintColor={colors.brand['700']}
                    />
                }
                renderItem={({ item }) => (
                    <ChatRoomRow
                        onPress={(partnerName) =>
                            navigation.navigate('ChatRoom', {
                                roomId: item.roomId,
                                routeId: item.routeId,
                                partnerName,
                            })
                        }
                        room={item}
                    />
                )}
                showsVerticalScrollIndicator={false}
            />
        </SafeAreaView>
    )
}
