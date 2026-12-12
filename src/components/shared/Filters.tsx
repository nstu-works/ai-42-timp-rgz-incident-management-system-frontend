'use client'

import { useEffect, useRef, useState } from 'react'

const FIELD =
  'rounded-md border border-[#27272a] bg-[#18181b] px-3 py-1.5 text-sm text-[#fafafa] outline-none focus:border-[#7c3aed]'

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
}

/**
 * Text field that reports changes 300 ms after the user stops typing.
 * Values this component already sent are remembered, so a late URL update that echoes an
 * older send does not overwrite what the user has typed since. Other URL changes
 * (e.g. a filter reset) are copied into the field.
 */
export function SearchInput({ value, onChange, placeholder }: SearchInputProps) {
  const [text, setText] = useState(value)
  const sent = useRef<string[]>([])

  useEffect(() => {
    const idx = sent.current.indexOf(value)
    if (idx >= 0) sent.current.splice(0, idx + 1)
    else setText(value)
  }, [value])

  useEffect(() => {
    if (text === value) return
    const t = setTimeout(() => {
      sent.current.push(text)
      onChange(text)
    }, 300)
    return () => clearTimeout(t)
  }, [text, value, onChange])

  return (
    <input
      type="text"
      placeholder={placeholder}
      value={text}
      onChange={(e) => setText(e.target.value)}
      className={`w-64 ${FIELD}`}
    />
  )
}

interface FilterSelectProps {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}

export function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={FIELD}>
      <option value="">{label}: все</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}
