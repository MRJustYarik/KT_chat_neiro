import { randomUUID } from 'node:crypto'

import { messages } from '../storage'
import type { Message, ConnectOptions } from '../types'

export default function handleConnect({ connections, connection }: ConnectOptions) {
    const newUserId = randomUUID()

    connections.set(newUserId, connection)

    // Уведомляем всех о новом пользователе
    const userJoinObject: Message = {
        type: "user:join",
        payload: newUserId
    }

    for (const userConnection of connections.values()) {
        userConnection.send(JSON.stringify(userJoinObject))
    }

    // Отправляем новому пользователю его ID
    const userIdMessage: Message = {
        type: "user_id",
        payload: newUserId
    }
    connection.send(JSON.stringify(userIdMessage))

    // Отправляем новому пользователю историю сообщений
    const messagesObject: Message = {
        type: "messages",
        payload: messages
    }

    // Отправляем новому пользователю список пользователей
    const usersObject: Message = {
        type: "users",
        payload: [...connections.keys()]
    }

    connection.send(JSON.stringify(messagesObject))
    connection.send(JSON.stringify(usersObject))

    return newUserId
}