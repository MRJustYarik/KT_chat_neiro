import type { Message, PayloadMessage, EventHandlerOptions, ReconnectPayload } from "../types"

export default function handleEvents({ message, messages, connections, ws }: EventHandlerOptions) {
    const messageString = message.toString()

    // Пробуем распарсить как JSON
    try {
        const data = JSON.parse(messageString)

        // Обработка объектных сообщений (служебные команды)
        if (typeof data === 'object' && data.type) {
            switch (data.type) {
                case 'new_message':
                    // Находим ID пользователя по соединению
                    let userId: string | null = null
                    for (const [id, connection] of connections.entries()) {
                        if (connection === ws) {
                            userId = id
                            break
                        }
                    }

                    if (!userId) {
                        console.log('User not found in connections')
                        return
                    }

                    const newMessagePayload: PayloadMessage = {
                        authorId: userId,
                        content: data.payload.content,
                        createdAt: Date.now()
                    }

                    const newMessage: Message = {
                        type: 'message',
                        payload: newMessagePayload
                    }

                    messages.push(newMessagePayload)

                    for (const client of connections.values()) {
                        client.send(JSON.stringify(newMessage))
                    }
                    return

                case 'get_history':
                    // Отправляем историю сообщений
                    const historyMessage: Message = {
                        type: 'messages',
                        payload: messages
                    }
                    ws.send(JSON.stringify(historyMessage))
                    return

                case 'user_reconnect':
                    // Обработка повторного подключения
                    const reconnectPayload = data.payload as ReconnectPayload
                    const reconnectUserId = reconnectPayload.userId

                    // Проверяем, существует ли такой ID в текущих подключениях
                    if (connections.has(reconnectUserId)) {
                        // Если ID уже занят, генерируем новый
                        console.log('User ID already in use, generating new one')
                        // Здесь можно отправить клиенту новый ID
                    } else {
                        // Обновляем соединение для существующего ID
                        let currentUserId: string | null = null
                        for (const [id, connection] of connections.entries()) {
                            if (connection === ws) {
                                currentUserId = id
                                break
                            }
                        }

                        if (currentUserId) {
                            connections.delete(currentUserId)
                            connections.set(reconnectUserId, ws)

                            // Уведомляем клиент о принятии старого ID
                            const reconnectAccepted: Message = {
                                type: 'user_reconnect_accepted',
                                payload: {
                                    userId: reconnectUserId
                                } as ReconnectPayload
                            }
                            ws.send(JSON.stringify(reconnectAccepted))

                            // Обновляем список пользователей для всех
                            const usersMessage: Message = {
                                type: 'users',
                                payload: [...connections.keys()]
                            }
                            for (const client of connections.values()) {
                                client.send(JSON.stringify(usersMessage))
                            }
                        }
                    }
                    return
            }
        }
    } catch (error) {
        // Если не JSON, то обрабатываем как простое текстовое сообщение
        console.log('Received text message:', messageString)

        // Находим ID пользователя по соединению
        let userId: string | null = null
        for (const [id, connection] of connections.entries()) {
            if (connection === ws) {
                userId = id
                break
            }
        }

        if (!userId) {
            console.log('User not found in connections')
            return
        }

        const newMessagePayload: PayloadMessage = {
            authorId: userId,
            content: messageString,
            createdAt: Date.now()
        }

        const newMessage: Message = {
            type: 'message',
            payload: newMessagePayload
        }

        messages.push(newMessagePayload)

        // Отправляем сообщение всем клиентам
        for (const client of connections.values()) {
            client.send(JSON.stringify(newMessage))
        }
    }
}