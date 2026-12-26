import { createPortal } from 'react-dom'

interface TooltipProps {
  visible: boolean
  x: number
  y: number
  content: string[]
  timestamp: string
  kind?: 'cv' | 'document' | 'vat'
  onMouseEnter: () => void
  onMouseLeave: () => void
}

const DOC_TYPE_LABELS: Record<string, string> = {
  DIPLOMA_CERTIFICATE: 'Diploma',
  JOB_CERTIFICATE: 'Job Certificate',
  INTERNSHIP_CERTIFICATE: 'Internship',
  ACKNOWLEDGEMENT_CERTIFICATE: 'Acknowledgement',
  DRIVING_LICENCE: 'Driving Licence',
  GERMAN_CERTIFICATE: 'German Certificate',
  ENGLISH_CERTIFICATE: 'English Certificate',
  CONTRACT: 'Contract',
  OTHER: 'Document',
}

const CV_SUBTYPES = new Set([
  'EXPERIENCE_ADDED',
  'EXPERIENCE_UPDATED',
  'EXPERIENCE_DELETED',
  'EDUCATION_ADDED',
  'EDUCATION_UPDATED',
  'EDUCATION_DELETED',
  'LANGUAGE_ADDED',
  'LANGUAGE_UPDATED',
  'LANGUAGE_DELETED',
  'CERTIFICATE_ADDED',
  'CERTIFICATE_UPDATED',
  'CERTIFICATE_DELETED',
  'DRIVING_LICENSE_ADDED',
  'DRIVING_LICENSE_UPDATED',
  'DRIVING_LICENSE_DELETED',
  'PROFILE_UPDATED',
  'PROFILE_ADDED',
  'PROFILE_DELETED',
])

type CvCategory =
  | 'experience'
  | 'education'
  | 'language'
  | 'certificate'
  | 'drivingLicence'
  | 'profile'
  | 'translation'

interface CategoryCounts {
  added: number
  updated: number
  deleted: number
  completed: number
}

function parseDetail(raw: string): {
  eventType: string
  subType?: string
  docType?: string
  level?: string
  fileName?: string
} {
  const parts = raw.split('|')
  const eventType = parts[0] ?? ''
  const result: ReturnType<typeof parseDetail> = { eventType }
  for (let i = 1; i < parts.length; i++) {
    const p = parts[i]
    if (p.startsWith('resumeId:')) continue
    else if (p.startsWith('level:')) result.level = p.slice(6)
    else if (p.startsWith('file:')) result.fileName = p.slice(5)
    else if (CV_SUBTYPES.has(p)) result.subType = p
    else if (p === p.toUpperCase() && p.length > 2) result.docType = p
  }
  return result
}

function getCategory(subType: string): CvCategory | null {
  if (subType.startsWith('EXPERIENCE')) return 'experience'
  if (subType.startsWith('EDUCATION')) return 'education'
  if (subType.startsWith('LANGUAGE')) return 'language'
  if (subType.startsWith('CERTIFICATE')) return 'certificate'
  if (subType.startsWith('DRIVING')) return 'drivingLicence'
  if (subType.startsWith('PROFILE')) return 'profile'
  return null
}

function getAction(subType: string): 'added' | 'updated' | 'deleted' | null {
  if (subType.endsWith('_ADDED')) return 'added'
  if (subType.endsWith('_UPDATED')) return 'updated'
  if (subType.endsWith('_DELETED')) return 'deleted'
  return null
}

function aggregateCvDetails(
  rawLines: string[],
): Map<CvCategory, CategoryCounts> {
  const map = new Map<CvCategory, CategoryCounts>()

  const ensure = (cat: CvCategory) => {
    if (!map.has(cat))
      map.set(cat, { added: 0, updated: 0, deleted: 0, completed: 0 })
    return map.get(cat)!
  }

  for (const raw of rawLines) {
    const { eventType, subType } = parseDetail(raw)

    if (eventType === 'CV_TRANSLATION_COMPLETED') {
      ensure('translation').completed += 1
      continue
    }

    if (eventType === 'CV_CREATED') {
      ensure('profile').added += 1
      continue
    }
    if (eventType === 'CV_DELETED') {
      ensure('profile').deleted += 1
      continue
    }
    if (eventType === 'CV_UPDATED') {
      if (subType) {
        const cat = getCategory(subType)
        const action = getAction(subType)
        if (cat && action) {
          ensure(cat)[action] += 1
        }
      }
    }
  }

  return map
}

const CATEGORY_LABELS: Record<CvCategory, string> = {
  experience: 'Job Experience',
  education: 'Education',
  language: 'Language',
  certificate: 'Certificate',
  drivingLicence: 'Driving Licence',
  profile: 'Profile',
  translation: 'Translation',
}

const CATEGORY_ORDER: CvCategory[] = [
  'experience',
  'education',
  'language',
  'certificate',
  'drivingLicence',
  'profile',
  'translation',
]

function formatDocLine(raw: string): string | null {
  const { eventType, docType, level, fileName } = parseDetail(raw)
  const typeLabel =
    (docType
      ? (DOC_TYPE_LABELS[docType] ?? docType.replace(/_/g, ' '))
      : 'Document') + (level ? ` (${level})` : '')
  switch (eventType) {
    case 'DOCUMENT_UPLOADED':
      return fileName
        ? `Uploaded ${typeLabel} — ${fileName}`
        : `Uploaded ${typeLabel}`
    case 'DOCUMENT_DELETED':
      return `Deleted ${typeLabel}`
    case 'DOCUMENT_UPDATED':
      return `Updated ${typeLabel}`
    default:
      return null
  }
}

function formatTimestamp(ts: string): string {
  if (!ts) return ''
  const d = new Date(ts)
  if (isNaN(d.getTime())) return ts
  return d.toLocaleString()
}

export function Tooltip({
  visible,
  x,
  y,
  content,
  timestamp,
  kind = 'document',
  onMouseEnter,
  onMouseLeave,
}: TooltipProps) {
  if (!visible) return null

  if (kind === 'cv') {
    const aggregated = aggregateCvDetails(content)
    const rows = CATEGORY_ORDER.filter(cat => aggregated.has(cat))

    if (rows.length === 0) return null

    return createPortal(
      <div
        className='border-blue-600 fixed z-[9999] min-w-[260px] max-w-[380px] border-[3px] bg-white p-4 shadow-2xl'
        style={{ left: `${x}px`, top: `${y + 8}px` }}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}>
        <div className='space-y-2'>
          {rows.map(cat => {
            const counts = aggregated.get(cat)!

            if (cat === 'translation') {
              return (
                <div
                  key={cat}
                  className='flex items-baseline gap-2 text-[0.85rem]'>
                  <span className='text-gray-400 shrink-0'>•</span>
                  <span className='text-gray-900 shrink-0 font-semibold'>
                    {CATEGORY_LABELS[cat]}:
                  </span>
                  <span className='text-gray-600'>
                    {counts.completed} completed
                  </span>
                </div>
              )
            }

            const parts: string[] = []
            if (counts.added > 0) parts.push(`${counts.added} added`)
            if (counts.updated > 0) parts.push(`${counts.updated} updated`)
            if (counts.deleted > 0) parts.push(`${counts.deleted} deleted`)
            const summary = parts.length > 0 ? parts.join('  ') : '—'
            return (
              <div
                key={cat}
                className='flex items-baseline gap-2 text-[0.85rem]'>
                <span className='text-gray-400 shrink-0'>•</span>
                <span className='text-gray-900 shrink-0 font-semibold'>
                  {CATEGORY_LABELS[cat]}:
                </span>
                <span className='text-gray-600'>{summary}</span>
              </div>
            )
          })}
        </div>
        <div className='border-gray-300 text-gray-500 mt-3 border-t pt-2 text-xs'>
          {formatTimestamp(timestamp)}
        </div>
      </div>,
      document.body,
    )
  }

  const lines = content
    .map(formatDocLine)
    .filter((l): l is string => l !== null)
  const unique = [...new Set(lines)]

  if (unique.length === 0) return null

  return createPortal(
    <div
      className='border-blue-600 fixed z-[9999] min-w-[220px] max-w-[340px] border-[3px] bg-white p-4 shadow-2xl'
      style={{ left: `${x}px`, top: `${y + 8}px` }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}>
      <div className='space-y-1'>
        {unique.map((line, i) => (
          <div key={i} className='text-gray-900 text-[0.85rem] font-medium'>
            • {line}
          </div>
        ))}
      </div>
      <div className='border-gray-300 text-gray-500 mt-3 border-t pt-2 text-xs'>
        {formatTimestamp(timestamp)}
      </div>
    </div>,
    document.body,
  )
}
