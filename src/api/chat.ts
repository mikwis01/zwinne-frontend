import { queryOptions } from '@tanstack/react-query'
import { Client } from '@stomp/stompjs'
import { apiClient } from '@/api/service/api'
import { config } from '@/consts/config'
import type { PagedModel } from '@/types/api'
import { getSession } from '@/utils/auth/session'

export type ChatSender = {
  id: number
  username: string
  email: string
  role: string
}

export type ChatMessage = {
  id: number
  projectId: number
  content: string
  sender: ChatSender
  createdAt: string
}

const CHAT_PAGE_SIZE = 50

export const projectChatQueryKey = (projectId: number) =>
  ['projects', projectId, 'chat'] as const

export const projectChatQueryOptions = (projectId: number) =>
  queryOptions({
    queryKey: projectChatQueryKey(projectId),
    queryFn: () =>
      apiClient
        .get<PagedModel<ChatMessage>>(`/projects/${projectId}/chat/messages`, {
          params: { size: CHAT_PAGE_SIZE }
        })
        .then(res => res.data.content),
    retry: false
  })

export const sendChatMessage = (projectId: number, content: string) =>
  apiClient
    .post<ChatMessage>(`/projects/${projectId}/chat/messages`, { content })
    .then(res => res.data)

export const createProjectChatClient = (
  projectId: number,
  onMessage: () => void
) => {
  const client = new Client({
    brokerURL: new URL(config.wsUrl, window.location.href).href.replace(
      /^http/,
      'ws'
    ),
    reconnectDelay: 5000,
    beforeConnect: stompClient => {
      stompClient.connectHeaders = {
        Authorization: `Bearer ${getSession()?.tokens.accessToken ?? ''}`
      }
    },
    onConnect: () => {
      onMessage()
      client.subscribe(`/topic/projects/${projectId}/chat`, onMessage)
    }
  })

  return client
}
