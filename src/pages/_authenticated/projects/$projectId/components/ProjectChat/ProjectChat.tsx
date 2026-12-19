import axios from 'axios'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  projectChatQueryKey,
  projectChatQueryOptions,
  sendChatMessage,
  type ChatMessage
} from '@/api/chat'
import { useSession } from '@/hooks/use-session'
import { cn } from '@/utils/cn'
import { formatDate, formatTime } from '@/utils/format-date'
import { getErrorMessage } from '@/utils/get-error-message'
import { toast } from '@/utils/toast'
import { useProjectChatUpdates } from '../../hooks/use-project-chat-updates'
import {
  chatMessageSchema,
  type ChatMessageFormValues
} from './chat-message-schema'

type ProjectChatProps = {
  projectId: number
}

const isOwnMessage = (message: ChatMessage, sessionSubject?: string) =>
  sessionSubject !== undefined &&
  [message.sender.email, message.sender.username].includes(sessionSubject)

const ChatNotice = ({ children }: { children: string }) => (
  <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-base-content/60">
    {children}
  </div>
)

export const ProjectChat = ({ projectId }: ProjectChatProps) => {
  const session = useSession()
  const queryClient = useQueryClient()
  const { data: messages, error } = useQuery(projectChatQueryOptions(projectId))
  const isForbidden =
    axios.isAxiosError(error) && error.response?.status === 403

  useProjectChatUpdates(projectId, messages !== undefined)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<ChatMessageFormValues>({
    resolver: zodResolver(chatMessageSchema),
    defaultValues: { content: '' }
  })

  const { mutate, isPending } = useMutation({
    mutationFn: (values: ChatMessageFormValues) =>
      sendChatMessage(projectId, values.content),
    onSuccess: async () => {
      reset()
      await queryClient.invalidateQueries({
        queryKey: projectChatQueryKey(projectId)
      })
    },
    onError: sendError => {
      toast.error(getErrorMessage(sendError, 'Nie udało się wysłać wiadomości'))
    }
  })

  return (
    <aside className="flex h-[36rem] w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 lg:sticky lg:top-6 lg:h-[calc(100vh-8rem)] lg:w-80 xl:w-96">
      <div className="flex items-center justify-between border-b border-base-300 bg-base-200/70 px-5 py-4">
        <h2 className="text-sm font-bold tracking-wider text-base-content/70 uppercase">
          Czat projektu
        </h2>
        <span className="badge badge-ghost badge-sm text-base-content/60">
          tylko członkowie
        </span>
      </div>

      {isForbidden && (
        <ChatNotice>
          Czat jest dostępny tylko dla osób przypisanych do tego projektu.
        </ChatNotice>
      )}

      {error && !isForbidden && (
        <ChatNotice>Nie udało się wczytać czatu.</ChatNotice>
      )}

      {!error && !messages && (
        <div className="flex flex-1 items-center justify-center">
          <span className="loading loading-md loading-spinner text-base-content/40" />
        </div>
      )}

      {messages && (
        <>
          {messages.length === 0 ? (
            <ChatNotice>Brak wiadomości. Napisz pierwszą!</ChatNotice>
          ) : (
            <ul className="flex flex-1 flex-col-reverse gap-1 overflow-y-auto px-4 py-3">
              {messages.map(message => {
                const own = isOwnMessage(message, session?.user.email)
                return (
                  <li
                    key={message.id}
                    className={cn('chat', own ? 'chat-end' : 'chat-start')}
                  >
                    <div className="chat-header text-xs text-base-content/60">
                      {own ? 'Ty' : message.sender.username}
                      <time
                        dateTime={message.createdAt}
                        title={formatDate(message.createdAt.slice(0, 10))}
                        className="ml-1 opacity-70"
                      >
                        {formatTime(message.createdAt)}
                      </time>
                    </div>
                    <div
                      className={cn(
                        'chat-bubble text-sm break-words whitespace-pre-wrap',
                        own ? 'chat-bubble-primary' : 'bg-base-200'
                      )}
                    >
                      {message.content}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          <form
            onSubmit={handleSubmit(values => mutate(values))}
            className="flex flex-col gap-1 border-t border-base-300 p-3"
          >
            <div className="flex gap-2">
              <input
                type="text"
                autoComplete="off"
                placeholder="Napisz wiadomość…"
                aria-label="Treść wiadomości"
                aria-invalid={errors.content ? true : undefined}
                {...register('content')}
                className={cn(
                  'input-bordered input flex-1',
                  errors.content && 'input-error'
                )}
              />
              <button
                type="submit"
                disabled={isPending}
                className="btn btn-primary"
              >
                {isPending ? (
                  <span className="loading loading-sm loading-spinner" />
                ) : (
                  'Wyślij'
                )}
              </button>
            </div>
            {errors.content && (
              <p className="pl-1 text-sm text-error">
                {errors.content.message}
              </p>
            )}
          </form>
        </>
      )}
    </aside>
  )
}
