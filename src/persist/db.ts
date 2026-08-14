import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { CatalogSound, Project, UserSampleMeta } from '../store/types'

const DB_NAME = 'liquidpulse'
const VERSION = 2

interface LPDB extends DBSchema {
  projects: {
    key: string
    value: Project
  }
  samples: {
    key: string
    value: { meta: UserSampleMeta; bytes: ArrayBuffer }
  }
  settings: {
    key: string
    value: unknown
  }
  libraryIndex: {
    key: string
    value: CatalogSound
  }
}

let dbPromise: Promise<IDBPDatabase<LPDB>> | null = null

function db() {
  if (!dbPromise) {
    dbPromise = openDB<LPDB>(DB_NAME, VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains('projects')) {
          database.createObjectStore('projects', { keyPath: 'id' })
        }
        if (!database.objectStoreNames.contains('samples')) {
          database.createObjectStore('samples')
        }
        if (!database.objectStoreNames.contains('settings')) {
          database.createObjectStore('settings')
        }
        if (!database.objectStoreNames.contains('libraryIndex')) {
          database.createObjectStore('libraryIndex', { keyPath: 'id' })
        }
      },
    })
  }
  return dbPromise
}

export async function saveProject(project: Project): Promise<void> {
  const d = await db()
  await d.put('projects', project)
  await d.put('settings', project.id, 'currentProjectId')
}

export async function loadProject(id: string): Promise<Project | undefined> {
  const d = await db()
  return d.get('projects', id)
}

export async function loadCurrentProject(): Promise<Project | undefined> {
  const d = await db()
  const id = (await d.get('settings', 'currentProjectId')) as string | undefined
  if (!id) return undefined
  return loadProject(id)
}

export async function saveUserSample(meta: UserSampleMeta, bytes: ArrayBuffer): Promise<void> {
  const d = await db()
  await d.put('samples', { meta, bytes }, meta.id)
}

export async function loadAllUserSamples(): Promise<{ meta: UserSampleMeta; bytes: ArrayBuffer }[]> {
  const d = await db()
  return d.getAll('samples')
}

export async function saveLibraryEntry(sound: CatalogSound): Promise<void> {
  const d = await db()
  await d.put('libraryIndex', sound)
}

export async function loadLibraryIndex(): Promise<CatalogSound[]> {
  const d = await db()
  return d.getAll('libraryIndex')
}

export async function saveSetting(key: string, value: unknown): Promise<void> {
  const d = await db()
  await d.put('settings', value, key)
}

export async function loadSetting<T>(key: string): Promise<T | undefined> {
  const d = await db()
  return (await d.get('settings', key)) as T | undefined
}
