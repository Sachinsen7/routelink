import { ChatRepository } from '../ports/chatRepository'

export class BlockUser {
    constructor(private readonly chatRepository: ChatRepository) {}

    async execute(input: { roomId: string; blockerId: string }) {
        if (!input.roomId || !input.blockerId) {
            throw new Error('roomId and blockerId are required')
        }

        const isParticipant = await this.chatRepository.isParticipant(
            input.roomId,
            input.blockerId
        )
        if (!isParticipant) {
            throw new Error('not a participant of this room')
        }

        const otherUserId = await this.chatRepository.getOtherParticipantId(
            input.roomId,
            input.blockerId
        )
        if (!otherUserId) {
            throw new Error('no other participant found in this room')
        }

        await this.chatRepository.blockUser(input.blockerId, otherUserId)

        return { blockedUserId: otherUserId }
    }
}
