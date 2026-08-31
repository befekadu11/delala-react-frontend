
import api from './api.js'

export const getConversations = () =>
  api.get('/api/chat/conversations/').then(r => r.data)

export const createConversation = (body) =>
  api.post('/api/chat/conversations/', body).then(r => r.data)

export const getConversation = (pk) =>
  api.get(`/api/chat/conversations/${pk}/`).then(r => r.data)

export const getMessages = () =>
  api.get('/api/chat/messages/').then(r => r.data)

export const sendMessage = (body) =>
  api.post('/api/chat/messages/', body).then(r => r.data)

export const markMessageRead = (pk) =>
  api.patch(`/api/chat/messages/${pk}/`, { is_read: true }).then(r => r.data)
