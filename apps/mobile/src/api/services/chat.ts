import { apiRequest } from '../http'
import type { ChatMessage, ChatRoom, ChatRoomSettings, ChatRoomSummary } from '../../types/chat'

export function listRooms(userId: string) {
    return apiRequest<ChatRoomSummary[]>('chat', `/chat/rooms?userId=${userId}`, {
        auth: true,
    })
}

export function createChatRoom(payload: {
    routeId: string
    routeRequestId?: string
    participantUserIds: string[]
}) {
    return apiRequest<ChatRoom>('chat', '/chat/rooms', {
        method: 'POST',
        auth: true,
        body: payload,
    })
}

export function listMessages(roomId: string) {
    return apiRequest<ChatMessage[]>(`chat`, `/chat/messages?roomId=${roomId}`, {
        auth: true,
    })
}

export function sendMessage(payload: {
    roomId: string
    senderId: string
    type?: 'TEXT' | 'IMAGE' | 'SYSTEM'
    content: string
}) {
    return apiRequest<{ id: string }>('chat', '/chat/send', {
        method: 'POST',
        auth: true,
        body: payload,
    })
}

export function markMessageRead(payload: { messageId: string; roomId: string; userId: string }) {
    return apiRequest<void>('chat', `/chat/messages/${payload.messageId}/read`, {
        method: 'POST',
        auth: true,
        body: { roomId: payload.roomId, userId: payload.userId },
    })
}

export function muteRoom(roomId: string, userId: string) {
    return apiRequest<void>('chat', `/chat/rooms/${roomId}/mute`, {
        method: 'POST',
        auth: true,
        body: { userId },
    })
}

export function unmuteRoom(roomId: string, userId: string) {
    return apiRequest<void>('chat', `/chat/rooms/${roomId}/mute?userId=${userId}`, {
        method: 'DELETE',
        auth: true,
    })
}

export function blockRoomPartner(roomId: string, blockerId: string) {
    return apiRequest<{ blockedUserId: string }>('chat', `/chat/rooms/${roomId}/block`, {
        method: 'POST',
        auth: true,
        body: { blockerId },
    })
}

export function clearChatMessages(roomId: string, userId: string) {
    return apiRequest<void>('chat', `/chat/rooms/${roomId}/messages?userId=${userId}`, {
        method: 'DELETE',
        auth: true,
    })
}

export function getRoomSettings(roomId: string, userId: string) {
    return apiRequest<ChatRoomSettings>('chat', `/chat/rooms/${roomId}/settings?userId=${userId}`, {
        auth: true,
    })
}

export function getPartnerPhone(roomId: string, requesterId: string, targetUserId: string) {
    return apiRequest<{ phone: string | null }>(
        'chat',
        `/chat/rooms/${roomId}/call/${targetUserId}?requesterId=${requesterId}`,
        { auth: true }
    )
}
