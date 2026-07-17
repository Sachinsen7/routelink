import { create } from 'zustand'

import { getErrorMessage } from '../api/errors'
import { getServiceWsUrl } from '../api/config'
import {
    blockRoomPartner,
    clearChatMessages,
    createChatRoom,
    getPartnerPhone,
    getRoomSettings,
    listMessages,
    listRooms,
    markMessageRead,
    muteRoom,
    sendMessage,
    unmuteRoom,
} from '../api/services/chat'
import type { ChatMessage, ChatRoomSummary, ChatSocketEvent } from '../types/chat'
import { useSessionStore } from './sessionStore'

let socket: WebSocket | null = null
let typingResetTimer: ReturnType<typeof setTimeout> | null = null

type ChatState = {
    activeRoomId: string | null
    activeRouteId: string | null
    partnerId: string | null
    partnerName: string
    partnerSubtitle: string
    messages: ChatMessage[]
    loading: boolean
    sending: boolean
    error: string | null
    typingPartner: boolean
    partnerOnline: boolean
    muted: boolean
    rooms: ChatRoomSummary[]
    roomsLoading: boolean
    loadRooms: () => Promise<void>
    openRoom: (payload: {
        roomId: string
        routeId?: string
        partnerName?: string
        partnerSubtitle?: string
    }) => void
    ensureRoom: (payload: {
        routeId: string
        routeRequestId?: string
        participantUserIds: string[]
        partnerName?: string
        partnerSubtitle?: string
    }) => Promise<string | null>
    loadMessages: (roomId?: string) => Promise<void>
    sendTextMessage: (content: string) => Promise<void>
    connectSocket: (roomId: string) => void
    disconnectSocket: () => void
    sendTyping: (isTyping: boolean) => void
    markLatestRead: () => Promise<void>
    loadSettings: () => Promise<void>
    toggleMute: () => Promise<void>
    blockPartner: () => Promise<void>
    clearConversation: () => Promise<void>
    fetchPartnerPhone: () => Promise<string | null>
}

export const useChatStore = create<ChatState>((set, get) => ({
    activeRoomId: null,
    activeRouteId: null,
    partnerId: null,
    partnerName: 'Verified traveler',
    partnerSubtitle: 'Traveling soon',
    messages: [],
    loading: false,
    sending: false,
    error: null,
    typingPartner: false,
    partnerOnline: false,
    rooms: [],
    roomsLoading: false,
    loadRooms: async () => {
        const userId = useSessionStore.getState().userId
        if (!userId) return

        set({ roomsLoading: true })

        try {
            const rooms = await listRooms(userId)
            set({ rooms, roomsLoading: false })
        } catch (error) {
            set({ roomsLoading: false, error: getErrorMessage(error) })
        }
    },
    muted: false,
    openRoom: ({ roomId, routeId, partnerName, partnerSubtitle }) =>
        set({
            activeRoomId: roomId,
            activeRouteId: routeId || null,
            partnerName: partnerName || 'Verified traveler',
            partnerSubtitle: partnerSubtitle || 'Traveling soon',
            typingPartner: false,
            partnerOnline: false,
        }),
    ensureRoom: async (payload) => {
        try {
            const room = await createChatRoom({
                routeId: payload.routeId,
                routeRequestId: payload.routeRequestId,
                participantUserIds: payload.participantUserIds,
            })

            get().openRoom({
                roomId: room.id,
                routeId: payload.routeId,
                partnerName: payload.partnerName,
                partnerSubtitle: payload.partnerSubtitle,
            })

            return room.id
        } catch (error) {
            set({ error: getErrorMessage(error) })
            return null
        }
    },
    loadMessages: async (roomId) => {
        const targetRoomId = roomId || get().activeRoomId
        if (!targetRoomId) return

        set({ loading: true, error: null })

        try {
            const messages = await listMessages(targetRoomId)
            set({ messages, loading: false })
        } catch (error) {
            set({ loading: false, error: getErrorMessage(error) })
        }
    },
    sendTextMessage: async (content) => {
        const roomId = get().activeRoomId
        const senderId = useSessionStore.getState().userId
        if (!roomId || !senderId || !content.trim()) return

        const optimisticMessage: ChatMessage = {
            id: `optimistic-${Date.now()}`,
            roomId,
            senderId,
            type: 'TEXT',
            content,
            createdAt: new Date().toISOString(),
            optimistic: true,
        }

        set((state) => ({
            sending: true,
            messages: [...state.messages, optimisticMessage],
        }))

        try {
            const response = await sendMessage({
                roomId,
                senderId,
                content,
            })

            set((state) => ({
                sending: false,
                messages: state.messages.map((message) =>
                    message.id === optimisticMessage.id
                        ? { ...message, id: response.id, optimistic: false }
                        : message
                ),
            }))
        } catch (error) {
            set((state) => ({
                sending: false,
                error: getErrorMessage(error),
                messages: state.messages.filter((message) => message.id !== optimisticMessage.id),
            }))
        }
    },
    connectSocket: (roomId) => {
        const userId = useSessionStore.getState().userId
        if (!userId) return

        if (socket) {
            socket.close()
            socket = null
        }

        const url = `${getServiceWsUrl('chat')}/chat/ws?roomId=${roomId}&userId=${userId}`
        const nextSocket = new WebSocket(url)
        socket = nextSocket

        nextSocket.onmessage = (event) => {
            if (socket !== nextSocket) return

            let data: ChatSocketEvent
            try {
                data = JSON.parse(String(event.data))
            } catch {
                return
            }

            if (data.type === 'message') {
                set((state) => {
                    if (state.messages.some((message) => message.id === data.message.id)) {
                        return state
                    }
                    return { messages: [...state.messages, data.message] }
                })
            } else if (data.type === 'typing') {
                if (data.userId !== userId) {
                    set({ typingPartner: data.isTyping })
                }
            } else if (data.type === 'presence') {
                if (data.userId !== userId) {
                    set({ partnerOnline: data.online })
                }
            } else if (data.type === 'online_users') {
                set({ partnerOnline: data.userIds.some((id) => id !== userId) })
            } else if (data.type === 'cleared') {
                set({ messages: [] })
            }
        }

        nextSocket.onclose = () => {
            if (socket === nextSocket) {
                socket = null
            }
        }
    },
    disconnectSocket: () => {
        if (socket) {
            socket.close()
            socket = null
        }
        if (typingResetTimer) {
            clearTimeout(typingResetTimer)
            typingResetTimer = null
        }
        set({ typingPartner: false, partnerOnline: false })
    },
    sendTyping: (isTyping) => {
        if (!socket || socket.readyState !== socket.OPEN) return
        socket.send(JSON.stringify({ type: 'typing', isTyping }))
    },
    markLatestRead: async () => {
        const { activeRoomId, messages } = get()
        const userId = useSessionStore.getState().userId
        const latest = messages[messages.length - 1]
        if (!activeRoomId || !userId || !latest || latest.optimistic) return

        try {
            await markMessageRead({ messageId: latest.id, roomId: activeRoomId, userId })
        } catch {
            return
        }
    },
    loadSettings: async () => {
        const { activeRoomId } = get()
        const userId = useSessionStore.getState().userId
        if (!activeRoomId || !userId) return

        try {
            const settings = await getRoomSettings(activeRoomId, userId)
            const partnerId =
                settings.participantUserIds.find((id) => id !== userId) ?? null
            set({ muted: settings.muted, partnerId })
        } catch (error) {
            set({ error: getErrorMessage(error) })
        }
    },
    toggleMute: async () => {
        const { activeRoomId, muted } = get()
        const userId = useSessionStore.getState().userId
        if (!activeRoomId || !userId) return

        try {
            if (muted) {
                await unmuteRoom(activeRoomId, userId)
            } else {
                await muteRoom(activeRoomId, userId)
            }
            set({ muted: !muted })
        } catch (error) {
            set({ error: getErrorMessage(error) })
        }
    },
    blockPartner: async () => {
        const { activeRoomId } = get()
        const userId = useSessionStore.getState().userId
        if (!activeRoomId || !userId) return

        try {
            await blockRoomPartner(activeRoomId, userId)
        } catch (error) {
            set({ error: getErrorMessage(error) })
        }
    },
    clearConversation: async () => {
        const { activeRoomId } = get()
        const userId = useSessionStore.getState().userId
        if (!activeRoomId || !userId) return

        try {
            await clearChatMessages(activeRoomId, userId)
            set({ messages: [] })
        } catch (error) {
            set({ error: getErrorMessage(error) })
        }
    },
    fetchPartnerPhone: async () => {
        const { activeRoomId, partnerId } = get()
        const userId = useSessionStore.getState().userId
        if (!activeRoomId || !userId || !partnerId) return null

        try {
            const result = await getPartnerPhone(activeRoomId, userId, partnerId)
            return result.phone
        } catch (error) {
            set({ error: getErrorMessage(error) })
            return null
        }
    },
}))
