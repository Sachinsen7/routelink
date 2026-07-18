export type ChatMessage = {
    id: string
    roomId: string
    senderId: string
    type: 'TEXT' | 'IMAGE' | 'SYSTEM'
    content: string
    createdAt: string
    optimistic?: boolean
}

export type ChatRoom = {
    id: string
}

export type ChatRoomSettings = {
    roomId: string
    muted: boolean
    participantUserIds: string[]
}

export type ChatRoomSummary = {
    roomId: string
    routeId: string
    otherUserId: string | null
    lastMessage: {
        content: string
        senderId: string
        createdAt: string
    } | null
    updatedAt: string
}

export type ChatSocketEvent =
    | { type: 'message'; message: ChatMessage }
    | { type: 'typing'; userId: string; isTyping: boolean }
    | { type: 'read'; messageId: string; userId: string; readAt: string }
    | { type: 'presence'; userId: string; online: boolean }
    | { type: 'online_users'; userIds: string[] }
    | { type: 'cleared' }
