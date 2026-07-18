import type { WebSocket } from 'ws'

type RoomConnection = {
    socket: WebSocket
    userId: string
}

const rooms = new Map<string, Set<RoomConnection>>()

export function joinRoom(roomId: string, connection: RoomConnection) {
    if (!rooms.has(roomId)) {
        rooms.set(roomId, new Set())
    }

    rooms.get(roomId)!.add(connection)
}

export function leaveRoom(roomId: string, connection: RoomConnection) {
    const connections = rooms.get(roomId)
    if (!connections) return

    connections.delete(connection)
    if (connections.size === 0) {
        rooms.delete(roomId)
    }
}

export function broadcastToRoom(roomId: string, payload: unknown, exclude?: WebSocket) {
    const connections = rooms.get(roomId)
    if (!connections) return

    const message = JSON.stringify(payload)

    for (const connection of connections) {
        if (connection.socket === exclude) continue
        if (connection.socket.readyState === connection.socket.OPEN) {
            connection.socket.send(message)
        }
    }
}

export function getOnlineUserIds(roomId: string): string[] {
    const connections = rooms.get(roomId)
    if (!connections) return []

    return Array.from(new Set(Array.from(connections).map((connection) => connection.userId)))
}

export function broadcastMessage(roomId: string, message: unknown) {
    broadcastToRoom(roomId, { type: 'message', message })
}
