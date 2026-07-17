import { ChatRepository } from '../ports/chatRepository'

export class SetRoomMute {
    constructor(private readonly chatRepository: ChatRepository) {}

    async execute(input: { roomId: string; userId: string; muted: boolean }) {
        if (!input.roomId || !input.userId) {
            throw new Error('roomId and userId are required')
        }

        const isParticipant = await this.chatRepository.isParticipant(input.roomId, input.userId)
        if (!isParticipant) {
            throw new Error('not a participant of this room')
        }

        await this.chatRepository.setRoomMuted(input.roomId, input.userId, input.muted)
    }
}
