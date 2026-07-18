import { ChatRepository } from '../ports/chatRepository'
import { PhoneLookupProvider } from '../ports/phoneLookupProvider'

export class GetCallContact {
    constructor(
        private readonly chatRepository: ChatRepository,
        private readonly phoneLookupProvider: PhoneLookupProvider
    ) {}

    async execute(input: { roomId: string; requesterId: string; targetUserId: string }) {
        if (!input.roomId || !input.requesterId || !input.targetUserId) {
            throw new Error('roomId, requesterId and targetUserId are required')
        }

        const [requesterIsParticipant, targetIsParticipant] = await Promise.all([
            this.chatRepository.isParticipant(input.roomId, input.requesterId),
            this.chatRepository.isParticipant(input.roomId, input.targetUserId),
        ])

        if (!requesterIsParticipant || !targetIsParticipant) {
            throw new Error('both users must be participants of this room')
        }

        const phone = await this.phoneLookupProvider.getPhone(input.targetUserId)
        return { phone }
    }
}
