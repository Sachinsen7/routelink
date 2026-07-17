export interface PhoneLookupProvider {
    getPhone(userId: string): Promise<string | null>
}
