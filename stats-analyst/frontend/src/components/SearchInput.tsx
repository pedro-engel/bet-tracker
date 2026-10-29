import { useState, useRef, useEffect } from 'react'
import { useDebounce } from '../lib/useDebounce'
import { useSearch } from '../hooks/useSearch'
import type { SearchResult } from '../api/types'
import styles from './SearchInput.module.css'

interface SearchInputProps {
  onSelect: (result: SearchResult) => void
  onValueChange?: (value: string) => void
}

// Autocomplete input that debounces 300ms and shows a SofaScore search dropdown
export default function SearchInput({ onSelect, onValueChange }: SearchInputProps) {
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const debouncedValue = useDebounce(value, 300)
  const trimmedDebounced = debouncedValue.trim()
  const { data, isLoading, isError } = useSearch(trimmedDebounced)
  const showDropdown = open && trimmedDebounced.length >= 2

  // Notify parent whenever the raw input value changes
  useEffect(() => {
    onValueChange?.(value)
  }, [value, onValueChange])

  // Close the dropdown on a mousedown event outside the component
  useEffect(() => {
    function handleMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [])

  // Close the dropdown when Escape is pressed
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') setOpen(false)
  }

  // Track each keystroke and keep the dropdown open
  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setValue(e.target.value)
    setOpen(true)
  }

  // Invoke parent callback and reset the input after a result is chosen
  function handleSelect(result: SearchResult) {
    onSelect(result)
    setValue('')
    setOpen(false)
  }

  return (
    <div ref={containerRef} className={styles.container}>
      <input
        type="search"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder="Buscar time..."
        className={styles.input}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
      {showDropdown && (
        <ul className={styles.dropdown} role="listbox">
          {isLoading ? (
            <li className={styles.statusRow}>Buscando...</li>
          ) : isError ? (
            <li className={styles.statusRow}>Erro na busca</li>
          ) : data && data.length > 0 ? (
            data.map(result => (
              <li
                key={result.id}
                className={styles.resultRow}
                role="option"
                aria-selected={false}
                onMouseDown={e => {
                  e.preventDefault()
                  handleSelect(result)
                }}
              >
                <img
                  src={result.logo}
                  alt=""
                  className={styles.logo}
                  onError={e => {
                    ;(e.target as HTMLImageElement).style.display = 'none'
                  }}
                />
                <span className={styles.name}>{result.name}</span>
                <span className={styles.country}>{result.country}</span>
              </li>
            ))
          ) : (
            <li className={styles.statusRow}>Sem resultados</li>
          )}
        </ul>
      )}
    </div>
  )
}
