import { ChatRepository, SendMessageInput } from '../ports/chatRepository'

export class SendMessage {
    constructor(private readonly chatRepository: ChatRepository) {}

    async execute(input: SendMessageInput) {
        if (!input.roomId || !input.senderId || !input.content) {
            throw new Error('roomId, senderId and content are required')
        }

        const otherUserId = await this.chatRepository.getOtherParticipantId(
            input.roomId,
            input.senderId
        )

        if (otherUserId) {
            const blocked = await this.chatRepository.isBlocked(otherUserId, input.senderId)
            if (blocked) {
                throw new Error('you have been blocked in this conversation')
            }
        }

        return this.chatRepository.sendMessage(input)
    }
}
