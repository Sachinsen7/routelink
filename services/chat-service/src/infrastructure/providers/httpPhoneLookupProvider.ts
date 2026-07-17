import { PhoneLookupProvider } from '../../application/ports/phoneLookupProvider'

export class HttpPhoneLookupProvider implements PhoneLookupProvider {
    constructor(private readonly authServiceUrl: string) {}

    async getPhone(userId: string): Promise<string | null> {
        const response = await fetch(`${this.authServiceUrl}/auth/internal/users/${userId}/phone`)

        if (!response.ok) {
            return null
        }

        const data = (await response.json()) as { phone: string | null }
        return data.phone
    }
}
