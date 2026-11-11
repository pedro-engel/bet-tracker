import { useState } from 'react'
import Button from './Button'
import Input from './Input'
import styles from './EntityEditModal.module.css'

// Describes a single editable field rendered inside the modal form
export interface FieldConfig {
  key: string
  label: string
  required?: boolean
}

interface EntityEditModalProps {
  title: string
  fields: FieldConfig[]
  initialValues: Record<string, string>
  onSave: (values: Record<string, string>) => void
  onClose: () => void
  isLoading?: boolean
  error?: string | null
}

// Generic modal for creating or editing a single entity — used by all management pages
export default function EntityEditModal({
  title,
  fields,
  initialValues,
  onSave,
  onClose,
  isLoading = false,
  error = null,
}: EntityEditModalProps): JSX.Element {
  // Tracks the current value of every field keyed by FieldConfig.key
  const [values, setValues] = useState<Record<string, string>>(initialValues)

  // Returns true when any required field is blank or a save is in flight
  const isSaveDisabled =
    isLoading || fields.some(f => f.required && (values[f.key] ?? '').trim() === '')

  // Propagates a single field change without touching sibling fields
  const handleChange = (key: string, value: string) =>
    setValues(prev => ({ ...prev, [key]: value }))

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.card} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <span className={styles.title}>{title}</span>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className={styles.body}>
          {fields.map(field => (
            <Input
              key={field.key}
              label={field.label}
              value={values[field.key] ?? ''}
              onChange={e => handleChange(field.key, e.target.value)}
              disabled={isLoading}
            />
          ))}

          {error != null && <p className={styles.error}>{error}</p>}
        </div>

        <div className={styles.actions}>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isLoading}>
            CANCEL
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={() => onSave(values)}
            disabled={isSaveDisabled}
          >
            {isLoading ? 'SAVING...' : 'SAVE'}
          </Button>
        </div>
      </div>
    </div>
  )
}
