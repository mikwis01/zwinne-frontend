import { delay, http, HttpResponse } from 'msw'
import type { Credentials, StudentRegistration } from '@/api/auth'
import type { ChatMessage } from '@/api/chat'
import type { Project } from '@/api/projects'
import type { PagedModel } from '@/types/api'
import { config } from '@/consts/config'
import { parseRoles } from '@/utils/auth/roles'
import type { Tokens } from '@/types/auth'
import {
  addChatMessage,
  addProjectMember,
  addUser,
  findChatMessages,
  findUserByEmail,
  findUserByNrIndeksu,
  isProjectMember,
  projects,
  saveProjects
} from './db'
import { createMockTokens, verifyMockToken } from './jwt'

const api = (path: string) => `${config.apiUrl}${path}`

const errorResponse = (status: number, message: string) =>
  HttpResponse.json({ status, message }, { status })

const getAccessPayload = (request: Request) => {
  const header = request.headers.get('Authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  return token ? verifyMockToken(token, 'access') : null
}

const authorizeChat = (request: Request, projectIdParam: unknown) => {
  const email = getAccessPayload(request)?.sub
  const user = email ? findUserByEmail(email) : undefined
  if (!user) {
    return { error: errorResponse(401, 'Brak autoryzacji') }
  }

  const projectId = Number(projectIdParam)
  if (!projects.some(project => project.projektId === projectId)) {
    return { error: errorResponse(404, 'Projekt nie istnieje') }
  }
  if (!isProjectMember(projectId, user.email)) {
    return {
      error: errorResponse(
        403,
        'Czat jest dostępny tylko dla członków projektu'
      )
    }
  }

  return { user, projectId }
}

export const handlers = [
  http.post(api('/register'), async ({ request }) => {
    await delay()
    const student = (await request.json()) as StudentRegistration

    if (findUserByEmail(student.email)) {
      return errorResponse(409, 'Konto z tym adresem e-mail już istnieje')
    }
    if (findUserByNrIndeksu(student.nrIndeksu)) {
      return errorResponse(409, 'Konto z tym numerem indeksu już istnieje')
    }

    addUser({ ...student, roles: ['STUDENT'] })
    return new HttpResponse(null, { status: 200 })
  }),

  http.post(api('/login'), async ({ request }) => {
    await delay()
    const { email, password } = (await request.json()) as Credentials
    const user = findUserByEmail(email)

    if (!user?.password || user.password !== password) {
      return errorResponse(401, 'Nieprawidłowy e-mail lub hasło')
    }

    return HttpResponse.json<Tokens>(createMockTokens(user))
  }),

  http.post(api('/refresh'), async ({ request }) => {
    const { refreshToken } = (await request.json()) as Partial<Tokens>
    const email = refreshToken
      ? verifyMockToken(refreshToken, 'refresh')?.sub
      : undefined
    const user = email ? findUserByEmail(email) : undefined

    if (!user) {
      return errorResponse(401, 'Token odświeżania stracił ważność')
    }

    return HttpResponse.json<Tokens>(createMockTokens(user))
  }),

  http.get(api('/projekty'), async ({ request }) => {
    await delay()

    if (!getAccessPayload(request)) {
      return errorResponse(401, 'Brak autoryzacji')
    }

    const params = new URL(request.url).searchParams
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 20)
    const nazwa = params.get('nazwa')?.toLowerCase() ?? ''

    const matching = projects
      .filter(project => project.nazwa.toLowerCase().includes(nazwa))
      .toSorted((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'))

    return HttpResponse.json<PagedModel<Project>>({
      content: matching.slice(page * size, (page + 1) * size),
      page: {
        size,
        number: page,
        totalElements: matching.length,
        totalPages: Math.ceil(matching.length / size)
      }
    })
  }),

  http.get(api('/projekty/:projektId'), async ({ request, params }) => {
    await delay()

    if (!getAccessPayload(request)) {
      return errorResponse(401, 'Brak autoryzacji')
    }

    const id = Number(params.projektId)
    const project = projects.find(p => p.projektId === id)
    if (!project) {
      return errorResponse(404, 'Projekt nie istnieje')
    }

    return HttpResponse.json<Project>(project)
  }),

  http.post(api('/projekty'), async ({ request }) => {
    await delay()
    const payload = getAccessPayload(request)

    if (!payload) {
      return errorResponse(401, 'Brak autoryzacji')
    }

    const body = (await request.json()) as Partial<Project>
    if (!body.nazwa || body.nazwa.trim().length < 3) {
      return errorResponse(400, 'Nazwa musi zawierać od 3 do 50 znaków')
    }

    const maxId = projects.reduce((max, p) => Math.max(max, p.projektId), 0)
    const nowIso = new Date().toISOString()
    const newProject: Project = {
      projektId: maxId + 1,
      nazwa: body.nazwa.trim(),
      opis: body.opis?.trim() || null,
      dataOddania: body.dataOddania || null,
      dataczasUtworzenia: nowIso.slice(0, 23),
      dataczasModyfikacji: null
    }

    projects.unshift(newProject)
    saveProjects()
    if (payload.sub) addProjectMember(newProject.projektId, payload.sub)
    return HttpResponse.json<Project>(newProject, { status: 201 })
  }),

  http.put(api('/projekty/:projektId'), async ({ request, params }) => {
    await delay()
    const payload = getAccessPayload(request)

    if (!payload) {
      return errorResponse(401, 'Brak autoryzacji')
    }

    const id = Number(params.projektId)
    const project = projects.find(p => p.projektId === id)
    if (!project) {
      return errorResponse(404, 'Projekt nie istnieje')
    }

    const body = (await request.json()) as Partial<Project>
    if (!body.nazwa || body.nazwa.trim().length < 3) {
      return errorResponse(400, 'Nazwa musi zawierać od 3 do 50 znaków')
    }

    project.nazwa = body.nazwa.trim()
    project.opis = body.opis?.trim() || null
    project.dataOddania = body.dataOddania || null
    project.dataczasModyfikacji = new Date().toISOString().slice(0, 23)
    saveProjects()

    return new HttpResponse(null, { status: 200 })
  }),

  http.delete(api('/projekty/:projektId'), async ({ request, params }) => {
    await delay()
    const payload = getAccessPayload(request)

    if (!payload) {
      return errorResponse(401, 'Brak autoryzacji')
    }
    if (!parseRoles(payload.roles).includes('PROWADZACY')) {
      return errorResponse(403, 'Tylko prowadzący może usuwać projekty')
    }

    const index = projects.findIndex(
      project => project.projektId === Number(params.projektId)
    )

    if (index === -1) {
      return errorResponse(404, 'Projekt nie istnieje')
    }

    projects.splice(index, 1)
    saveProjects()
    return new HttpResponse(null, { status: 200 })
  }),

  http.get(
    api('/projects/:projectId/chat/messages'),
    async ({ request, params }) => {
      await delay()
      const auth = authorizeChat(request, params.projectId)
      if (auth.error) return auth.error

      const size = Number(new URL(request.url).searchParams.get('size') ?? 50)
      const messages = findChatMessages(auth.projectId)

      return HttpResponse.json<PagedModel<ChatMessage>>({
        content: messages.slice(0, size),
        page: {
          size,
          number: 0,
          totalElements: messages.length,
          totalPages: Math.ceil(messages.length / size)
        }
      })
    }
  ),

  http.post(
    api('/projects/:projectId/chat/messages'),
    async ({ request, params }) => {
      await delay()
      const auth = authorizeChat(request, params.projectId)
      if (auth.error) return auth.error

      const { content } = (await request.json()) as { content?: string }
      const trimmed = content?.trim() ?? ''
      if (!trimmed || trimmed.length > 4000) {
        return errorResponse(400, 'Wiadomość musi mieć od 1 do 4000 znaków')
      }

      return HttpResponse.json<ChatMessage>(
        addChatMessage(auth.projectId, auth.user, trimmed),
        { status: 201 }
      )
    }
  )
]
