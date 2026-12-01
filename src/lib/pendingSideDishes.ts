const keyFor = (userId: string) => `mealplan.pendingSideDishes.${userId}`

// Another tab may be mid-save, so only entries old enough count as leftovers.
type PendingEntry = { id: string; addedAt: number }

const isEntry = (item: unknown): item is PendingEntry =>
  typeof item === 'object' &&
  item !== null &&
  typeof (item as PendingEntry).id === 'string' &&
  typeof (item as PendingEntry).addedAt === 'number'

// Storage can be blocked or full, and that must never stop a save.
const readEntries = (userId: string): PendingEntry[] => {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(keyFor(userId)) ?? '[]',
    )
    return Array.isArray(parsed) ? parsed.filter(isEntry) : []
  } catch {
    return []
  }
}

const writeEntries = (userId: string, entries: PendingEntry[]) => {
  try {
    if (entries.length === 0) {
      localStorage.removeItem(keyFor(userId))
    } else {
      localStorage.setItem(keyFor(userId), JSON.stringify(entries))
    }
  } catch {
    // Ignored, as above.
  }
}

export const readPendingIds = (userId: string): string[] =>
  readEntries(userId).map((entry) => entry.id)

export const readPendingIdsOlderThan = (
  userId: string,
  minAgeMs: number,
  now = Date.now(),
): string[] =>
  readEntries(userId)
    .filter((entry) => now - entry.addedAt >= minAgeMs)
    .map((entry) => entry.id)

export const addPendingId = (userId: string, id: string, now = Date.now()) => {
  const entries = readEntries(userId)
  if (!entries.some((entry) => entry.id === id)) {
    writeEntries(userId, [...entries, { id, addedAt: now }])
  }
}

export const removePendingId = (userId: string, id: string) =>
  writeEntries(
    userId,
    readEntries(userId).filter((entry) => entry.id !== id),
  )
