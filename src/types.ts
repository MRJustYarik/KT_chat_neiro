import type { WebSocket } from 'ws'

export type Event =
    | "messages"
    | "message"
    | "users"
    | "user:join"
    | "user:left"
    | "new_message"
    | "user_id"
    | "user_reconnect"
    | "user_reconnect_accepted"

export type PayloadMessage = {
    authorId: string,
    content: string,
    createdAt: number,
}

export type PayloadUser = string

export type ReconnectPayload = {
    userId: string
}

export type Message = {
    type: Event,
    payload:
    | PayloadMessage[]
    | PayloadUser[]
    | PayloadMessage
    | PayloadUser
    | string[]
    | string
    | ReconnectPayload
}

export type Connections = Map<string, WebSocket>

export type ConnectOptions = {
    connections: Connections,
    connection: WebSocket
}

export type DisconnectOptions = {
    connections: Connections,
    newUserId: string
}

export type EventHandlerOptions = {
    message: Buffer | ArrayBuffer | Buffer[],
    messages: PayloadMessage[],
    connections: Connections,
    ws: WebSocket
}