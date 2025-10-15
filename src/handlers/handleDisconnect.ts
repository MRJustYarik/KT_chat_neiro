import type { DisconnectOptions } from "../types"
import { messages } from '../storage'

export default function handleDisconnect({ connections, newUserId }: DisconnectOptions) {
    connections.delete(newUserId)

    // Уведомляем всех об отключении пользователя
    const userLeftMessage = {
        type: "user:left",
        payload: newUserId
    }

    for (const connection of connections.values()) {
        connection.send(JSON.stringify(userLeftMessage))
    }

    // Обновляем список пользователей для всех
    const usersMessage = {
        type: "users",
        payload: [...connections.keys()]
    }

    for (const connection of connections.values()) {
        connection.send(JSON.stringify(usersMessage))
    }
}