import { z } from 'zod'

export const chatMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Wpisz treść wiadomości')
    .max(4000, 'Wiadomość może mieć maksymalnie 4000 znaków')
})

export type ChatMessageFormValues = z.infer<typeof chatMessageSchema>
