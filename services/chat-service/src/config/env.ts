import 'dotenv/config'

export interface AppConfig {
    port: number
    databaseUrl: string
    redisUrl: string
    authServiceUrl: string
}

export function loadConfig(): AppConfig {
    const port = Number(process.env.PORT || 4004)
    const databaseUrl = process.env.DATABASE_URL || ''
    const redisUrl = process.env.REDIS_URL || ''
    const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001'

    if (!databaseUrl) {
        throw new Error('DATABASE_URL is required')
    }

    return {
        port,
        databaseUrl,
        redisUrl,
        authServiceUrl,
    }
}
