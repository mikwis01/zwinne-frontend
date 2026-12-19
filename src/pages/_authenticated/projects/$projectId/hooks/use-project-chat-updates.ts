import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { createProjectChatClient, projectChatQueryKey } from '@/api/chat'
import { config } from '@/consts/config'

export const useProjectChatUpdates = (projectId: number, enabled: boolean) => {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!enabled || config.apiMocking) return

    const client = createProjectChatClient(projectId, () => {
      void queryClient.invalidateQueries({
        queryKey: projectChatQueryKey(projectId)
      })
    })
    client.activate()

    return () => {
      void client.deactivate()
    }
  }, [projectId, enabled, queryClient])
}
