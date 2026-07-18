import { ChatRepository } from '../ports/chatRepository'

export class ListRoomsForUser {
    constructor(private readonly chatRepository: ChatRepository) {}

    execute(userId: string) {
        if (!userId) {
            throw new Error('userId is required')
        }

        return this.chatRepository.listRoomsForUser(userId)
    }
}
