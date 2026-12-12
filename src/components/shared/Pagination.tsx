'use client'

import { Button } from '@/components/ui/button'

const SIZES = [10, 20, 50, 100]

interface PaginationProps {
  page: number
  size: number
  total: number
  pages: number
  onPageChange: (page: number) => void
  onSizeChange: (size: number) => void
}

export function Pagination({ page, size, total, pages, onPageChange, onSizeChange }: PaginationProps) {
  const lastPage = Math.max(1, pages)
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#a1a1aa]">
      <div className="flex items-center gap-4">
        <span>Страница {page} из {lastPage}</span>
        <span>Всего: {total}</span>
      </div>
      <div className="flex items-center gap-2">
        <select
          aria-label="Размер страницы"
          value={size}
          onChange={(e) => onSizeChange(Number(e.target.value))}
          className="rounded-md border border-[#27272a] bg-[#18181b] px-2 py-1 text-sm text-[#fafafa] outline-none focus:border-[#7c3aed]"
        >
          {SIZES.map((s) => (
            <option key={s} value={s}>
              {s} на странице
            </option>
          ))}
        </select>
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Назад
        </Button>
        <Button variant="outline" size="sm" disabled={page >= lastPage} onClick={() => onPageChange(page + 1)}>
          Вперёд
        </Button>
      </div>
    </div>
  )
}
