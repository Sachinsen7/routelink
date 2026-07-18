import { FastifyInstance } from 'fastify'
import { loadConfig } from '../../../config/env'
import { BlockUser } from '../../../application/usecases/blockUser'
import { ClearChatMessages } from '../../../application/usecases/clearChatMessages'
import { CreateChatRoom } from '../../../application/usecases/createChatRoom'
import { GetCallContact } from '../../../application/usecases/getCallContact'
import { GetRoomSettings } from '../../../application/usecases/getRoomSettings'
import { ListMessages } from '../../../application/usecases/listMessages'
import { ListRoomsForUser } from '../../../application/usecases/listRoomsForUser'
import { MarkMessageRead } from '../../../application/usecases/markMessageRead'
import { SendMessage } from '../../../application/usecases/sendMessage'
import { SetRoomMute } from '../../../application/usecases/setRoomMute'
import { HttpPhoneLookupProvider } from '../../../infrastructure/providers/httpPhoneLookupProvider'
import { PrismaChatRepository } from '../../../infrastructure/repositories/prismaChatRepository'
import {
    broadcastToRoom,
    getOnlineUserIds,
    joinRoom,
    leaveRoom,
} from '../../../infrastructure/ws/connectionManager'

export async function registerChatRoutes(app: FastifyInstance) {
    const config = loadConfig()
    const chatRepository = new PrismaChatRepository()
    const phoneLookupProvider = new HttpPhoneLookupProvider(config.authServiceUrl)

    const createChatRoom = new CreateChatRoom(chatRepository)
    const listMessages = new ListMessages(chatRepository)
    const listRoomsForUser = new ListRoomsForUser(chatRepository)
    const sendMessage = new SendMessage(chatRepository)
    const markMessageRead = new MarkMessageRead(chatRepository)
    const setRoomMute = new SetRoomMute(chatRepository)
    const blockUser = new BlockUser(chatRepository)
    const clearChatMessages = new ClearChatMessages(chatRepository)
    const getRoomSettings = new GetRoomSettings(chatRepository)
    const getCallContact = new GetCallContact(chatRepository, phoneLookupProvider)

    app.post('/chat/rooms', async (request, reply) => {
        try {
            const body = request.body as {
                routeId?: string
                routeRequestId?: string
                participantUserIds?: string[]
            }

            if (!body?.routeId || !body.participantUserIds?.length) {
                return reply
                    .code(400)
                    .send({ message: 'routeId and participantUserIds are required' })
            }

            const result = await createChatRoom.execute({
                routeId: body.routeId,
                routeRequestId: body.routeRequestId,
                participantUserIds: body.participantUserIds,
            })

            return reply.code(201).send(result)
        } catch (error) {
            return reply.code(400).send({ message: (error as Error).message })
        }
    })

    app.get('/chat/rooms', async (request, reply) => {
        try {
            const query = request.query as { userId?: string }
            if (!query?.userId) {
                return reply.code(400).send({ message: 'userId is required' })
            }

            const rooms = await listRoomsForUser.execute(query.userId)
            return reply.send(rooms)
        } catch (error) {
            return reply.code(400).send({ message: (error as Error).message })
        }
    })

    app.get('/chat/messages', async (request, reply) => {
        const query = request.query as { roomId?: string }
        if (!query?.roomId) {
            return reply.code(400).send({ message: 'roomId is required' })
        }

        const messages = await listMessages.execute(query.roomId)
        return reply.send(messages)
    })

    app.post('/chat/send', async (request, reply) => {
        try {
            const body = request.body as {
                roomId?: string
                senderId?: string
                type?: 'TEXT' | 'IMAGE' | 'SYSTEM'
                content?: string
            }

            if (!body?.roomId || !body?.senderId || !body?.content) {
                return reply
                    .code(400)
                    .send({ message: 'roomId, senderId and content are required' })
            }

            const result = await sendMessage.execute({
                roomId: body.roomId,
                senderId: body.senderId,
                type: body.type || 'TEXT',
                content: body.content,
            })

            broadcastToRoom(body.roomId, {
                type: 'message',
                message: {
                    id: result.id,
                    roomId: body.roomId,
                    senderId: body.senderId,
                    type: body.type || 'TEXT',
                    content: body.content,
                    createdAt: new Date().toISOString(),
                },
            })

            return reply.code(201).send(result)
        } catch (error) {
            return reply.code(400).send({ message: (error as Error).message })
        }
    })

    app.post('/chat/messages/:id/read', async (request, reply) => {
        try {
            const params = request.params as { id: string }
            const body = request.body as { userId?: string; roomId?: string }

            if (!body?.userId) {
                return reply.code(400).send({ message: 'userId is required' })
            }

            await markMessageRead.execute({ messageId: params.id, userId: body.userId })

            if (body.roomId) {
                broadcastToRoom(body.roomId, {
                    type: 'read',
                    messageId: params.id,
                    userId: body.userId,
                    readAt: new Date().toISOString(),
                })
            }

            return reply.code(204).send()
        } catch (error) {
            return reply.code(400).send({ message: (error as Error).message })
        }
    })

    app.post('/chat/rooms/:roomId/mute', async (request, reply) => {
        try {
            const params = request.params as { roomId: string }
            const body = request.body as { userId?: string }

            if (!body?.userId) {
                return reply.code(400).send({ message: 'userId is required' })
            }

            await setRoomMute.execute({ roomId: params.roomId, userId: body.userId, muted: true })
            return reply.code(204).send()
        } catch (error) {
            return reply.code(400).send({ message: (error as Error).message })
        }
    })

    app.delete('/chat/rooms/:roomId/mute', async (request, reply) => {
        try {
            const params = request.params as { roomId: string }
            const query = request.query as { userId?: string }

            if (!query?.userId) {
                return reply.code(400).send({ message: 'userId is required' })
            }

            await setRoomMute.execute({
                roomId: params.roomId,
                userId: query.userId,
                muted: false,
            })
            return reply.code(204).send()
        } catch (error) {
            return reply.code(400).send({ message: (error as Error).message })
        }
    })

    app.post('/chat/rooms/:roomId/block', async (request, reply) => {
        try {
            const params = request.params as { roomId: string }
            const body = request.body as { blockerId?: string }

            if (!body?.blockerId) {
                return reply.code(400).send({ message: 'blockerId is required' })
            }

            const result = await blockUser.execute({
                roomId: params.roomId,
                blockerId: body.blockerId,
            })
            return reply.send(result)
        } catch (error) {
            return reply.code(400).send({ message: (error as Error).message })
        }
    })

    app.delete('/chat/rooms/:roomId/messages', async (request, reply) => {
        try {
            const params = request.params as { roomId: string }
            const query = request.query as { userId?: string }

            if (!query?.userId) {
                return reply.code(400).send({ message: 'userId is required' })
            }

            await clearChatMessages.execute({ roomId: params.roomId, userId: query.userId })
            broadcastToRoom(params.roomId, { type: 'cleared' })
            return reply.code(204).send()
        } catch (error) {
            return reply.code(400).send({ message: (error as Error).message })
        }
    })

    app.get('/chat/rooms/:roomId/settings', async (request, reply) => {
        try {
            const params = request.params as { roomId: string }
            const query = request.query as { userId?: string }

            if (!query?.userId) {
                return reply.code(400).send({ message: 'userId is required' })
            }

            const settings = await getRoomSettings.execute({
                roomId: params.roomId,
                userId: query.userId,
            })
            return reply.send(settings)
        } catch (error) {
            return reply.code(400).send({ message: (error as Error).message })
        }
    })

    app.get('/chat/rooms/:roomId/call/:userId', async (request, reply) => {
        try {
            const params = request.params as { roomId: string; userId: string }
            const query = request.query as { requesterId?: string }

            if (!query?.requesterId) {
                return reply.code(400).send({ message: 'requesterId is required' })
            }

            const result = await getCallContact.execute({
                roomId: params.roomId,
                requesterId: query.requesterId,
                targetUserId: params.userId,
            })
            return reply.send(result)
        } catch (error) {
            return reply.code(400).send({ message: (error as Error).message })
        }
    })

    app.get('/chat/ws', { websocket: true }, (connection, request) => {
        const query = request.query as { roomId?: string; userId?: string }
        const { roomId, userId } = query

        if (!roomId || !userId) {
            connection.socket.close(1008, 'roomId and userId are required')
            return
        }

        chatRepository.isParticipant(roomId, userId).then((isParticipant) => {
            if (!isParticipant) {
                connection.socket.close(1008, 'not a participant of this room')
                return
            }

            const connectionEntry = { socket: connection.socket, userId }
            joinRoom(roomId, connectionEntry)
            broadcastToRoom(roomId, { type: 'presence', userId, online: true })
            connection.socket.send(
                JSON.stringify({ type: 'online_users', userIds: getOnlineUserIds(roomId) })
            )

            connection.socket.on('message', (raw: Buffer) => {
                try {
                    const data = JSON.parse(raw.toString()) as { type?: string; isTyping?: boolean }

                    if (data.type === 'typing') {
                        broadcastToRoom(
                            roomId,
                            { type: 'typing', userId, isTyping: Boolean(data.isTyping) },
                            connection.socket
                        )
                    }
                } catch {
                    return
                }
            })

            connection.socket.on('close', () => {
                leaveRoom(roomId, connectionEntry)
                broadcastToRoom(roomId, { type: 'presence', userId, online: false })
            })
        })
    })
}
