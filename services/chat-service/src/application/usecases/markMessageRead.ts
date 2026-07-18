import { ChatRepository } from '../ports/chatRepository'

export class MarkMessageRead {
    constructor(private readonly chatRepository: ChatRepository) {}

    execute(input: { messageId: string; userId: string }) {
        if (!input.messageId || !input.userId) {
            throw new Error('messageId and userId are required')
        }

        return this.chatRepository.markMessageRead(input.messageId, input.userId)
    }
}
