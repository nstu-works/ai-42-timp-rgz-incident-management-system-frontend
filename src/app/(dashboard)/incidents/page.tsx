'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PageContainer } from '@/components/layout/PageContainer'
import { IncidentTable } from '@/components/incidents/IncidentTable'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Pagination } from '@/components/shared/Pagination'
import { FilterSelect, SearchInput } from '@/components/shared/Filters'
import { useRole } from '@/hooks/useRole'
import { getPageMeta, usePageParams } from '@/hooks/usePageParams'
import {
  useListIncidentsV1IncidentsGet,
  useDeleteIncidentV1IncidentsIncidentIdDelete,
} from '@/api/generated/incidents/incidents'

const STATUS_OPTIONS = [
  { value: 'open', label: 'Открыт' },
  { value: 'in_progress', label: 'В работе' },
  { value: 'localized', label: 'Локализован' },
  { value: 'closed', label: 'Закрыт' },
]
const THREAT_OPTIONS = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))

export default function IncidentsPage() {
  return (
    <Suspense>
      <IncidentsContent />
    </Suspense>
  )
}

function IncidentsContent() {
  const { isGuard, canEdit, canDelete } = useRole()
  const router = useRouter()
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const { page, size, filters, setPage, setSize, setFilter } = usePageParams()
  const { data, isLoading } = useListIncidentsV1IncidentsGet({
    page,
    size,
    status: (filters.status || undefined) as any,
    threat_level: filters.threat_level ? Number(filters.threat_level) : undefined,
    q: filters.q || undefined,
  })
  const meta = getPageMeta(data)
  const deleteMutation = useDeleteIncidentV1IncidentsIncidentIdDelete()

  const incidents = (data as any)?.data?.data ?? []

  function handleDelete() {
    if (!deleteId) return
    deleteMutation.mutate(
      { incidentId: deleteId },
      { onSuccess: () => setDeleteId(null) }
    )
  }

  return (
    <PageContainer
      title="Инциденты"
      action={
        <Link
          href="/incidents/new"
          className="inline-flex items-center rounded-lg bg-[#7c3aed] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#6d28d9]"
        >
          Добавить
        </Link>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput
          placeholder="Поиск по заголовку"
          value={filters.q ?? ''}
          onChange={(v) => setFilter('q', v)}
        />
        <FilterSelect label="Статус" value={filters.status ?? ''} options={STATUS_OPTIONS} onChange={(v) => setFilter('status', v)} />
        <FilterSelect label="Угроза" value={filters.threat_level ?? ''} options={THREAT_OPTIONS} onChange={(v) => setFilter('threat_level', v)} />
      </div>
      <IncidentTable
        data={incidents}
        isLoading={isLoading}
        onEdit={canEdit ? (id) => router.push(`/incidents/${id}?mode=edit`) : undefined}
        onDelete={canDelete ? setDeleteId : undefined}
      />
      <Pagination
        page={page}
        size={size}
        total={meta?.total ?? 0}
        pages={meta?.pages ?? 0}
        onPageChange={setPage}
        onSizeChange={setSize}
      />
      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Удалить инцидент?"
        description="Действие необратимо. Удаление доступно только для закрытых инцидентов."
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
      />
    </PageContainer>
  )
}
