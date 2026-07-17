export interface CreateRoomInput {
    routeId: string
    routeRequestId?: string
    participantUserIds: string[]
}

export interface SendMessageInput {
    roomId: string
    senderId: string
    type: 'TEXT' | 'IMAGE' | 'SYSTEM'
    content: string
}

export interface RoomSettings {
    roomId: string
    muted: boolean
    participantUserIds: string[]
}

export interface RoomSummary {
    roomId: string
    routeId: string
    otherUserId: string | null
    lastMessage: {
        content: string
        senderId: string
        createdAt: Date
    } | null
    updatedAt: Date
}

export interface ChatRepository {
    createRoom(input: CreateRoomInput): Promise<{ id: string }>
    listMessages(roomId: string): Promise<unknown[]>
    sendMessage(input: SendMessageInput): Promise<{ id: string }>
    isParticipant(roomId: string, userId: string): Promise<boolean>
    getOtherParticipantId(roomId: string, userId: string): Promise<string | null>
    markMessageRead(messageId: string, userId: string): Promise<void>
    setRoomMuted(roomId: string, userId: string, muted: boolean): Promise<void>
    isRoomMuted(roomId: string, userId: string): Promise<boolean>
    blockUser(blockerId: string, blockedId: string): Promise<void>
    isBlocked(blockerId: string, blockedId: string): Promise<boolean>
    clearMessages(roomId: string): Promise<void>
    getRoomSettings(roomId: string, userId: string): Promise<RoomSettings>
    listRoomsForUser(userId: string): Promise<RoomSummary[]>
}
