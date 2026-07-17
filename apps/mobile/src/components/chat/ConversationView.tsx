import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, FlatList, Image, Linking, Pressable, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Card } from '../ui/Card'
import { TopBar } from '../ui/TopBar'
import { ChatSettingsSheet } from './ChatSettingsSheet'
import { media } from '../../constants/media'
import { typography } from '../../constants/typography'
import { useChatStore } from '../../store/chatStore'
import { useSessionStore } from '../../store/sessionStore'
import { cn } from '../../utils/cn'
import { formatTimeAgo } from '../../utils/format'

type ConversationViewProps = {
    onBack?: () => void
}

const TYPING_IDLE_MS = 2000

export function ConversationView({ onBack }: ConversationViewProps) {
    const [message, setMessage] = useState('')
    const [settingsOpen, setSettingsOpen] = useState(false)
    const userId = useSessionStore((state) => state.userId)
    const typingIdleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const {
        activeRoomId,
        partnerName,
        partnerSubtitle,
        partnerOnline,
        typingPartner,
        muted,
        messages,
        loadMessages,
        sendTextMessage,
        sending,
        connectSocket,
        disconnectSocket,
        sendTyping,
        markLatestRead,
        loadSettings,
        toggleMute,
        blockPartner,
        clearConversation,
        fetchPartnerPhone,
    } = useChatStore()

    useFocusEffect(
        useCallback(() => {
            if (!activeRoomId) return

            loadMessages(activeRoomId)
            loadSettings()
            connectSocket(activeRoomId)

            return () => {
                disconnectSocket()
            }
        }, [activeRoomId, connectSocket, disconnectSocket, loadMessages, loadSettings])
    )

    useEffect(() => {
        if (activeRoomId) {
            loadMessages(activeRoomId)
        }
    }, [activeRoomId, loadMessages])

    useEffect(() => {
        if (messages.length > 0) {
            markLatestRead()
        }
    }, [messages, markLatestRead])

    function handleChangeMessage(value: string) {
        setMessage(value)
        sendTyping(true)

        if (typingIdleTimer.current) {
            clearTimeout(typingIdleTimer.current)
        }

        typingIdleTimer.current = setTimeout(() => {
            sendTyping(false)
        }, TYPING_IDLE_MS)
    }

    async function handleCall() {
        const phone = await fetchPartnerPhone()
        if (!phone) {
            Alert.alert('No phone number', "This traveler hasn't shared a phone number yet.")
            return
        }

        Linking.openURL(`tel:${phone}`)
    }

    if (!activeRoomId) {
        return (
            <SafeAreaView className="flex-1 bg-surface-base">
                <TopBar title="Chat" />
                <View className="flex-1 items-center justify-center px-6">
                    <Card className="w-full items-center gap-4 bg-surface-card py-10">
                        <View className="h-14 w-14 items-center justify-center rounded-pill bg-brand-100">
                            <MaterialCommunityIcons
                                color="#4648D4"
                                name="message-text-outline"
                                size={26}
                            />
                        </View>
                        <Text
                            className={cn(typography.classes.headline, 'text-lg text-text-primary')}
                        >
                            No active conversation yet
                        </Text>
                        <Text
                            className={cn(
                                typography.classes.bodyMedium,
                                'text-center text-sm leading-6 text-text-secondary'
                            )}
                        >
                            Accept a route request or open a route detail page to start chatting
                            with a verified traveler.
                        </Text>
                    </Card>
                </View>
            </SafeAreaView>
        )
    }

    return (
        <SafeAreaView className="flex-1 bg-surface-base">
            <TopBar
                leftSlot={
                    onBack ? (
                        <Ionicons color="#464554" name="arrow-back" onPress={onBack} size={22} />
                    ) : undefined
                }
                rightSlot={
                    <View className="flex-row items-center gap-3">
                        <Ionicons
                            color="#767586"
                            name="call-outline"
                            onPress={handleCall}
                            size={20}
                        />
                        <Ionicons
                            color="#767586"
                            name="ellipsis-vertical"
                            onPress={() => setSettingsOpen(true)}
                            size={20}
                        />
                    </View>
                }
                title="Chat"
            />

            <View className="px-6 pb-4">
                <Card className="flex-row items-center gap-3 rounded-[24px] bg-surface-card px-4 py-3">
                    <Image className="h-10 w-10 rounded-pill" source={{ uri: media.traveler }} />
                    <View className="flex-1">
                        <Text
                            className={cn(typography.classes.headline, 'text-sm text-text-primary')}
                        >
                            {partnerName}
                        </Text>
                        <Text
                            className={cn(
                                typography.classes.bodyMedium,
                                'text-xs text-text-secondary'
                            )}
                        >
                            {typingPartner
                                ? 'Typing...'
                                : partnerOnline
                                  ? 'Online now'
                                  : partnerSubtitle}
                        </Text>
                    </View>
                    {muted && (
                        <MaterialCommunityIcons color="#767586" name="bell-off-outline" size={16} />
                    )}
                    <View
                        className={cn(
                            'h-3 w-3 rounded-pill',
                            partnerOnline ? 'bg-success-500' : 'bg-stroke-muted'
                        )}
                    />
                </Card>
            </View>

            <FlatList
                contentContainerClassName="gap-4 px-6 pb-4"
                data={messages}
                keyExtractor={(item) => item.id}
                ListFooterComponent={
                    typingPartner ? (
                        <View className="items-start">
                            <View className="rounded-[24px] rounded-tl-[8px] bg-surface-card px-4 py-3">
                                <Text
                                    className={cn(
                                        typography.classes.bodyMedium,
                                        'text-sm text-text-muted'
                                    )}
                                >
                                    {partnerName} is typing...
                                </Text>
                            </View>
                        </View>
                    ) : null
                }
                ListHeaderComponent={
                    <View className="rounded-[20px] bg-brand-100 px-4 py-3">
                        <Text
                            className={cn(typography.classes.bodyMedium, 'text-xs text-brand-900')}
                        >
                            Always communicate within the app for safety.
                        </Text>
                    </View>
                }
                renderItem={({ item }) => {
                    const mine = item.senderId === userId

                    return (
                        <View className={mine ? 'items-end' : 'items-start'}>
                            <View
                                className={`max-w-[84%] rounded-[24px] px-4 py-3 ${
                                    mine
                                        ? 'rounded-tr-[8px] bg-brand-700'
                                        : 'rounded-tl-[8px] bg-surface-card'
                                }`}
                            >
                                {item.type === 'IMAGE' ? (
                                    <Image
                                        className="mb-3 h-48 w-56 rounded-[18px]"
                                        source={{ uri: media.package }}
                                    />
                                ) : null}
                                <Text
                                    className={cn(
                                        typography.classes.bodyMedium,
                                        `text-sm leading-6 ${mine ? 'text-white' : 'text-text-primary'}`
                                    )}
                                >
                                    {item.content}
                                </Text>
                            </View>
                            <Text
                                className={cn(
                                    typography.classes.bodyMedium,
                                    'mt-1 text-[10px] text-text-muted'
                                )}
                            >
                                {formatTimeAgo(item.createdAt)}
                            </Text>
                        </View>
                    )
                }}
                showsVerticalScrollIndicator={false}
            />

            <View className="flex-row items-end gap-3 px-4 pb-32 pt-2">
                <View className="h-12 w-12 items-center justify-center rounded-pill bg-surface-high">
                    <Ionicons color="#767586" name="add" size={20} />
                </View>
                <View className="flex-1 rounded-[24px] bg-surface-muted px-4 py-3">
                    <TextInput
                        className={cn(
                            typography.classes.body,
                            'min-h-10 text-base text-text-primary'
                        )}
                        multiline
                        onChangeText={handleChangeMessage}
                        placeholder="Type a message..."
                        placeholderTextColor="#767586"
                        value={message}
                    />
                </View>
                <Pressable
                    className="h-12 w-12 items-center justify-center rounded-pill bg-brand-700"
                    disabled={sending || !message.trim()}
                    onPress={async () => {
                        const nextMessage = message.trim()
                        if (!nextMessage) return

                        sendTyping(false)
                        await sendTextMessage(nextMessage)
                        setMessage('')
                    }}
                >
                    <Ionicons color="#FFFFFF" name="arrow-up" size={20} />
                </Pressable>
            </View>

            <ChatSettingsSheet
                muted={muted}
                onBlock={blockPartner}
                onClear={clearConversation}
                onClose={() => setSettingsOpen(false)}
                onToggleMute={toggleMute}
                visible={settingsOpen}
            />
        </SafeAreaView>
    )
}
