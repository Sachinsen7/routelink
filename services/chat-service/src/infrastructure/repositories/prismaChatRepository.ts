import {
    ChatRepository,
    CreateRoomInput,
    RoomSettings,
    RoomSummary,
    SendMessageInput,
} from '../../application/ports/chatRepository'
import { prisma } from '../db/prisma'

export class PrismaChatRepository implements ChatRepository {
    async createRoom(input: CreateRoomInput) {
        const room = await prisma.chatRoom.create({
            data: {
                routeId: input.routeId,
                routeRequestId: input.routeRequestId,
                participants: {
                    create: input.participantUserIds.map((userId) => ({ userId })),
                },
            },
        })

        return { id: room.id }
    }

    async listMessages(roomId: string) {
        return prisma.message.findMany({
            where: { roomId },
            orderBy: { createdAt: 'asc' },
        })
    }

    async sendMessage(input: SendMessageInput) {
        const message = await prisma.message.create({
            data: {
                roomId: input.roomId,
                senderId: input.senderId,
                type: input.type,
                content: input.content,
            },
        })

        return { id: message.id }
    }

    async isParticipant(roomId: string, userId: string) {
        const participant = await prisma.chatParticipant.findUnique({
            where: { roomId_userId: { roomId, userId } },
        })

        return Boolean(participant)
    }

    async getOtherParticipantId(roomId: string, userId: string) {
        const participant = await prisma.chatParticipant.findFirst({
            where: { roomId, userId: { not: userId } },
        })

        return participant?.userId ?? null
    }

    async markMessageRead(messageId: string, userId: string) {
        await prisma.messageRead.upsert({
            where: { messageId_userId: { messageId, userId } },
            create: { messageId, userId },
            update: { readAt: new Date() },
        })
    }

    async setRoomMuted(roomId: string, userId: string, muted: boolean) {
        if (muted) {
            await prisma.mutedRoom.upsert({
                where: { roomId_userId: { roomId, userId } },
                create: { roomId, userId },
                update: {},
            })
        } else {
            await prisma.mutedRoom.deleteMany({ where: { roomId, userId } })
        }
    }

    async isRoomMuted(roomId: string, userId: string) {
        const muted = await prisma.mutedRoom.findUnique({
            where: { roomId_userId: { roomId, userId } },
        })

        return Boolean(muted)
    }

    async blockUser(blockerId: string, blockedId: string) {
        await prisma.blockedUser.upsert({
            where: { blockerId_blockedId: { blockerId, blockedId } },
            create: { blockerId, blockedId },
            update: {},
        })
    }

    async isBlocked(blockerId: string, blockedId: string) {
        const blocked = await prisma.blockedUser.findUnique({
            where: { blockerId_blockedId: { blockerId, blockedId } },
        })

        return Boolean(blocked)
    }

    async clearMessages(roomId: string) {
        await prisma.message.deleteMany({ where: { roomId } })
    }

    async getRoomSettings(roomId: string, userId: string): Promise<RoomSettings> {
        const [muted, participants] = await Promise.all([
            this.isRoomMuted(roomId, userId),
            prisma.chatParticipant.findMany({ where: { roomId } }),
        ])

        return {
            roomId,
            muted,
            participantUserIds: participants.map((participant) => participant.userId),
        }
    }

    async listRoomsForUser(userId: string): Promise<RoomSummary[]> {
        const participations = await prisma.chatParticipant.findMany({
            where: { userId },
            include: {
                room: {
                    include: {
                        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
                        participants: true,
                    },
                },
            },
        })

        const summaries = participations.map((participation) => {
            const otherParticipant = participation.room.participants.find(
                (participant) => participant.userId !== userId
            )
            const lastMessage = participation.room.messages[0] ?? null

            return {
                roomId: participation.room.id,
                routeId: participation.room.routeId,
                otherUserId: otherParticipant?.userId ?? null,
                lastMessage: lastMessage
                    ? {
                          content: lastMessage.content,
                          senderId: lastMessage.senderId,
                          createdAt: lastMessage.createdAt,
                      }
                    : null,
                updatedAt: lastMessage?.createdAt ?? participation.room.createdAt,
            }
        })

        return summaries.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    }
}
