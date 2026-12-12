'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PageContainer } from '@/components/layout/PageContainer'
import { UserTable } from '@/components/users/UserTable'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { useRole } from '@/hooks/useRole'
import { Pagination } from '@/components/shared/Pagination'
import { FilterSelect } from '@/components/shared/Filters'
import { getPageMeta, usePageParams } from '@/hooks/usePageParams'
import {
  useListUsersV1UsersGet,
  useDeleteUserV1UsersUserIdDelete,
} from '@/api/generated/users/users'

const ROLE_OPTIONS = [
  { value: 'guard', label: 'Охранник' },
  { value: 'operator', label: 'Оператор' },
  { value: 'analyst', label: 'Аналитик' },
  { value: 'admin', label: 'Администратор' },
]
const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Активен' },
  { value: 'false', label: 'Заблокирован' },
]

export default function UsersPage() {
  return (
    <Suspense>
      <UsersContent />
    </Suspense>
  )
}

function UsersContent() {
  const { canViewUsers, isAdmin } = useRole()
  const router = useRouter()
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const { page, size, filters, setPage, setSize, setFilter } = usePageParams()
  const { data, isLoading, refetch } = useListUsersV1UsersGet({
    page,
    size,
    role: (filters.role || undefined) as any,
    is_active: filters.is_active ? filters.is_active === 'true' : undefined,
  })
  const meta = getPageMeta(data)
  const deleteMutation = useDeleteUserV1UsersUserIdDelete()

  const users = (data as any)?.data?.data ?? []

  if (!canViewUsers) {
    return <EmptyState message="Недостаточно прав для просмотра пользователей" />
  }

  function handleDelete() {
    if (!deleteId) return
    deleteMutation.mutate(
      { userId: deleteId },
      {
        onSuccess: () => {
          setDeleteId(null)
          refetch()
        },
      }
    )
  }

  return (
    <PageContainer
      title="Пользователи"
      action={
        isAdmin ? (
          <Link
            href="/users/new"
            className="inline-flex items-center rounded-lg bg-[#7c3aed] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#6d28d9]"
          >
            Добавить
          </Link>
        ) : null
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <FilterSelect label="Роль" value={filters.role ?? ''} options={ROLE_OPTIONS} onChange={(v) => setFilter('role', v)} />
        <FilterSelect label="Статус" value={filters.is_active ?? ''} options={ACTIVE_OPTIONS} onChange={(v) => setFilter('is_active', v)} />
      </div>
      <UserTable
        data={users}
        isLoading={isLoading}
        onEdit={isAdmin ? (id) => router.push(`/users/${id}?mode=edit`) : undefined}
        onDelete={isAdmin ? setDeleteId : undefined}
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
        title="Удалить пользователя?"
        description="Действие необратимо. Пользователь будет удалён из системы."
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
      />
    </PageContainer>
  )
}
