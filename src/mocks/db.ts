import type { ChatMessage, ChatSender } from '@/api/chat'
import type { Project } from '@/api/projects'
import type { Role } from '@/types/auth'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from './demo-accounts'

export type MockUser = {
  studentId: number
  imie: string
  nazwisko: string
  nrIndeksu: string | null
  email: string
  stacjonarny: boolean
  password: string | null
  roles: Role[]
}

const STORAGE_KEY = 'mock.users'

const SEED_USERS: MockUser[] = [
  {
    studentId: 1,
    imie: 'Anna',
    nazwisko: 'Nowak',
    nrIndeksu: '123456',
    email: DEMO_ACCOUNTS.student,
    stacjonarny: true,
    password: DEMO_PASSWORD,
    roles: ['STUDENT']
  },
  {
    studentId: 2,
    imie: 'Piotr',
    nazwisko: 'Kowalski',
    nrIndeksu: null,
    email: DEMO_ACCOUNTS.prowadzacy,
    stacjonarny: false,
    password: DEMO_PASSWORD,
    roles: ['PROWADZACY']
  }
]

const loadUsers = (): MockUser[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as MockUser[]) : SEED_USERS
  } catch {
    return SEED_USERS
  }
}

let users = loadUsers()

const saveUsers = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users))
  } catch {}
}

export const findUserByEmail = (email: string) =>
  users.find(user => user.email.toLowerCase() === email.toLowerCase())

export const findUserByNrIndeksu = (nrIndeksu: string) =>
  users.find(user => user.nrIndeksu === nrIndeksu)

export const addUser = (user: Omit<MockUser, 'studentId'>) => {
  const created = {
    ...user,
    studentId: Math.max(0, ...users.map(({ studentId }) => studentId)) + 1
  }
  users = [...users, created]
  saveUsers()
  return created
}

const PROJECTS: [string, string][] = [
  [
    'Rozpoznawanie znaków drogowych',
    'Projekt i implementacja wielowarstwowej sieci neuronowej.'
  ],
  [
    'System rezerwacji sal wykładowych',
    'Rezerwacja sal z podglądem dostępności w kalendarzu.'
  ],
  [
    'Budżet domowy',
    'Aplikacja do śledzenia wydatków z kategoriami i raportami miesięcznymi.'
  ],
  [
    'Platforma e-learningowa',
    'Kursy, quizy i śledzenie postępów dla szkół średnich.'
  ],
  [
    'Analiza sentymentu opinii',
    'Klasyfikacja opinii klientów z wykorzystaniem modeli NLP.'
  ],
  [
    'Sklep z częściami rowerowymi',
    'Sklep internetowy z koszykiem i integracją płatności.'
  ],
  [
    'Symulator ruchu drogowego',
    'Symulacja skrzyżowań i optymalizacja cykli świateł.'
  ],
  ['Przewodnik po kampusie', 'Mobilna mapa budynków i sal z wyszukiwarką.'],
  ['Chatbot dziekanatu', 'Odpowiedzi na najczęstsze pytania studentów 24/7.'],
  [
    'Zgłaszanie awarii w akademiku',
    'Zgłoszenia usterek ze statusami i powiadomieniami.'
  ],
  [
    'Generator planu zajęć',
    'Układanie planu z uwzględnieniem ograniczeń prowadzących.'
  ],
  [
    'Monitoring jakości powietrza',
    'Czujniki IoT i dashboard z historią pomiarów.'
  ],
  [
    'Gra edukacyjna z matematyki',
    'Gra przeglądarkowa dla uczniów szkół podstawowych.'
  ],
  [
    'Wyszukiwarka praktyk studenckich',
    'Agregator ofert praktyk z filtrowaniem po kierunku.'
  ],
  ['Nauka słówek', 'Fiszki z algorytmem powtórek rozłożonych w czasie.'],
  ['System biblioteczny', 'Katalog, wypożyczenia i rezerwacje książek.'],
  ['Rozpoznawanie mowy', 'Transkrypcja nagrań w języku polskim.'],
  ['Wymiana podręczników', 'Portal ogłoszeń wymiany używanych książek.'],
  ['Dziennik treningowy', 'Plany treningowe i statystyki postępów.'],
  [
    'Wizualizacja algorytmów sortowania',
    'Animacje krok po kroku dla popularnych algorytmów.'
  ],
  [
    'Głosowanie online dla samorządu',
    'Anonimowe głosowania z weryfikacją uprawnień.'
  ],
  ['Dzielenie rachunków', 'Rozliczanie wspólnych wydatków w grupie znajomych.'],
  ['Kalendarz wydarzeń uczelnianych', 'Wydarzenia, zapisy i przypomnienia.']
]

const DAY_MS = 24 * 60 * 60 * 1000
const PROJECTS_STORAGE_KEY = 'mock.projects'

const toLocalDateTime = (date: Date) => date.toISOString().slice(0, 23)
const toLocalDate = (date: Date) => date.toISOString().slice(0, 10)

const now = Date.now()

const SEED_PROJECTS: Project[] = PROJECTS.map(([nazwa, opis], index) => {
  const createdAt = now - (90 - index * 3) * DAY_MS
  return {
    projektId: index + 1,
    nazwa,
    opis,
    dataczasUtworzenia: toLocalDateTime(new Date(createdAt)),
    dataczasModyfikacji: toLocalDateTime(
      new Date(createdAt + (index + 1) * DAY_MS)
    ),
    dataOddania: toLocalDate(new Date(now + (index * 6 - 30) * DAY_MS))
  }
})

const loadProjects = (): Project[] => {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Project[]) : [...SEED_PROJECTS]
  } catch {
    return [...SEED_PROJECTS]
  }
}

export const projects: Project[] = loadProjects()

export const saveProjects = () => {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects))
  } catch {}
}

const MEMBERS_STORAGE_KEY = 'mock.projectMembers'
const CHAT_STORAGE_KEY = 'mock.chat'

const SEED_MEMBERS: Record<number, string[]> = {
  1: [DEMO_ACCOUNTS.student, DEMO_ACCOUNTS.prowadzacy],
  2: [DEMO_ACCOUNTS.student],
  3: [DEMO_ACCOUNTS.student, DEMO_ACCOUNTS.prowadzacy],
  4: [DEMO_ACCOUNTS.prowadzacy]
}

const loadJson = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

const saveJson = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

const projectMembers = loadJson<Record<number, string[]>>(
  MEMBERS_STORAGE_KEY,
  SEED_MEMBERS
)

export const isProjectMember = (projektId: number, email: string) =>
  (projectMembers[projektId] ?? []).some(
    member => member.toLowerCase() === email.toLowerCase()
  )

export const addProjectMember = (projektId: number, email: string) => {
  if (isProjectMember(projektId, email)) return
  projectMembers[projektId] = [...(projectMembers[projektId] ?? []), email]
  saveJson(MEMBERS_STORAGE_KEY, projectMembers)
}

const toChatSender = (user: MockUser): ChatSender => ({
  id: user.studentId,
  username: `${user.imie} ${user.nazwisko}`,
  email: user.email,
  role: user.roles[0] ?? 'STUDENT'
})

const [seedStudent, seedProwadzacy] = SEED_USERS

const SEED_CHAT: ChatMessage[] =
  seedStudent && seedProwadzacy
    ? [
        {
          id: 1,
          projectId: 1,
          content: 'Dzień dobry, jak idą prace nad modelem?',
          sender: toChatSender(seedProwadzacy),
          createdAt: new Date(now - 2 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 2,
          projectId: 1,
          content: 'Zbiór danych gotowy, zaczynamy trening sieci.',
          sender: toChatSender(seedStudent),
          createdAt: new Date(now - 60 * 60 * 1000).toISOString()
        }
      ]
    : []

const chatMessages = loadJson<ChatMessage[]>(CHAT_STORAGE_KEY, SEED_CHAT)

export const findChatMessages = (projectId: number) =>
  chatMessages
    .filter(message => message.projectId === projectId)
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))

export const addChatMessage = (
  projectId: number,
  sender: MockUser,
  content: string
) => {
  const message: ChatMessage = {
    id: Math.max(0, ...chatMessages.map(({ id }) => id)) + 1,
    projectId,
    content,
    sender: toChatSender(sender),
    createdAt: new Date().toISOString()
  }
  chatMessages.push(message)
  saveJson(CHAT_STORAGE_KEY, chatMessages)
  return message
}
