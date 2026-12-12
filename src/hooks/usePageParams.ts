'use client'

import { useCallback } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

const DEFAULT_SIZE = 20

/** Page, size and filters stored in the URL query string. */
export function usePageParams(defaults: { size?: number } = {}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const size = Number(searchParams.get('size')) || defaults.size || DEFAULT_SIZE

  const filters: Record<string, string> = {}
  searchParams.forEach((value, key) => {
    if (key !== 'page' && key !== 'size') filters[key] = value
  })

  const update = useCallback(
    (mutate: (p: URLSearchParams) => void) => {
      const next = new URLSearchParams(searchParams.toString())
      mutate(next)
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname)
    },
    [router, pathname, searchParams]
  )

  return {
    page,
    size,
    filters,
    setPage: (p: number) => update((q) => q.set('page', String(p))),
    setSize: (s: number) =>
      update((q) => {
        q.set('size', String(s))
        q.delete('page')
      }),
    setFilter: (key: string, value: string | null) =>
      update((q) => {
        if (value) q.set(key, value)
        else q.delete(key)
        q.delete('page')
      }),
  }
}

export interface PageMeta {
  total: number
  page: number
  size: number
  pages: number
}

/** Extracts `meta` from an orval/axios list response. */
export function getPageMeta(response: unknown): PageMeta | undefined {
  return (response as any)?.data?.meta ?? undefined
}
