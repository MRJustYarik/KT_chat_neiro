// Глобальные переменные для хранения состояния
let currentUserId = null
let messageHistory = []

// Функции для работы с localStorage
function getStoredUserId() {
    return localStorage.getItem('chatUserId')
}

function setStoredUserId(userId) {
    localStorage.setItem('chatUserId', userId)
}

function removeStoredUserId() {
    localStorage.removeItem('chatUserId')
}

function renderMessage(message) {
    const messagesArea = document.querySelector('.messages-area')
    const messageElement = document.createElement('div')

    const isMyMessage = message.authorId === currentUserId
    const messageClass = isMyMessage ? 'message message-own' : 'message message-other'

    const time = new Date(message.createdAt).toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit'
    })

    messageElement.className = messageClass
    messageElement.innerHTML = `
        ${!isMyMessage ? `<div class="message-sender">${getUserName(message.authorId)}</div>` : ''}
        <div class="message-bubble">
            ${message.content}
            <div class="message-time">${time}</div>
        </div>
        ${isMyMessage ? `<div class="message-sender">Вы</div>` : ''}
    `

    messagesArea.appendChild(messageElement)
    messagesArea.scrollTop = messagesArea.scrollHeight
}

function getUserName(userId) {
    if (userId === currentUserId) {
        return 'Вы'
    }
    return userId.substring(0, 8) + '...'
}

function renderAllMessages() {
    const messagesArea = document.querySelector('.messages-area')
    messagesArea.innerHTML = ''

    const sortedMessages = [...messageHistory].sort((a, b) => a.createdAt - b.createdAt)

    sortedMessages.forEach(message => {
        renderMessage(message)
    })
}

function renderUsers(users) {
    const usersList = document.querySelector('.users-list')
    const onlineCount = document.querySelector('.online-count')

    usersList.innerHTML = ''

    users.forEach((user, index) => {
        const userElement = document.createElement('div')
        userElement.className = 'user-item'

        const firstLetter = getUserName(user).charAt(0).toUpperCase()
        const colors = ['#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6']
        const color = colors[index % colors.length]

        userElement.innerHTML = `
            <div class="user-avatar" style="background: ${color}">${firstLetter}</div>
            <div class="user-name">${getUserName(user)}${user === currentUserId ? ' (Вы)' : ''}</div>
        `

        usersList.appendChild(userElement)
    })

    onlineCount.textContent = `${users.length} онлайн`
}

function sendMessage(event) {
    event.preventDefault()
    const formElement = event.target
    const inputElement = formElement.elements.newMessage
    const newMessage = inputElement.value.trim()

    if (!newMessage) {
        return
    }

    inputElement.value = ''

    // Отправляем как JSON объект
    const messageData = {
        type: 'new_message',
        payload: {
            content: newMessage
        }
    }
    connection.send(JSON.stringify(messageData))

    // Сразу добавляем в историю и перерисовываем
    const tempMessage = {
        content: newMessage,
        authorId: currentUserId,
        createdAt: Date.now()
    }
    //messageHistory.push(tempMessage)
    renderAllMessages()
}

// Установка обработчика формы
const formElement = document.querySelector('.message-form')
formElement.addEventListener("submit", sendMessage)

const wsUrl = 'ws://localhost:9009'
const connection = new WebSocket(wsUrl)

connection.addEventListener('open', () => {
    console.log('Connected')
    const statusElement = document.querySelector('.connection-status')
    statusElement.textContent = '● Подключено'
    statusElement.className = 'connection-status connected'

    // Проверяем, есть ли сохраненный ID
    const storedUserId = getStoredUserId()
    if (storedUserId) {
        console.log('Found stored user ID:', storedUserId)
        // Уведомляем сервер о повторном подключении с тем же ID
        connection.send(JSON.stringify({
            type: 'user_reconnect',
            payload: {
                userId: storedUserId
            }
        }))
    }
})

connection.addEventListener('message', (event) => {
    try {
        const data = JSON.parse(event.data)
        console.log('Received:', data)

        const { type, payload } = data

        if (type === "user_id") {
            // Получаем наш ID при подключении и сохраняем его
            currentUserId = payload
            setStoredUserId(payload)
            console.log('My user ID:', currentUserId)

        } else if (type === "messages") {
            // Получаем историю сообщений при подключении
            messageHistory = payload
            renderAllMessages()

        } else if (type === "message") {
            // Новое сообщение
            messageHistory.push(payload)
            renderAllMessages()

        } else if (type === "users") {
            renderUsers(payload)

        } else if (type === "user:join") {
            // Новый пользователь подключился
            console.log('User joined:', payload)

        } else if (type === "user:left") {
            // Пользователь отключился
            console.log('User left:', payload)

        } else if (type === "user_reconnect_accepted") {
            // Сервер принял наш старый ID
            currentUserId = payload.userId
            console.log('Reconnected with existing ID:', currentUserId)
        }
    } catch (error) {
        console.error('Error parsing message:', error)
    }
})

connection.addEventListener('error', (error) => {
    console.error('WebSocket error:', error)
    const statusElement = document.querySelector('.connection-status')
    statusElement.textContent = '● Ошибка подключения'
    statusElement.className = 'connection-status disconnected'
})

connection.addEventListener('close', () => {
    console.log('Disconnected')
    const statusElement = document.querySelector('.connection-status')
    statusElement.textContent = '● Отключено'
    statusElement.className = 'connection-status disconnected'
})

// Очистка localStorage при закрытии страницы (опционально)
window.addEventListener('beforeunload', () => {
    // Если хотите, чтобы ID сохранялся навсегда, удалите эту строку
    // removeStoredUserId()
})