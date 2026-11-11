import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCompetitionsWithCounts } from '../hooks/useManagementData'
import {
  usePatchCompetition,
  useDeleteCompetition,
  usePostCompetition,
} from '../hooks/useMutations'
import EntityEditModal, { type FieldConfig } from '../components/EntityEditModal'
import type { Competition } from '../api/types'
import styles from './Championships.module.css'

// Fields for the create/edit modal
const FIELDS: FieldConfig[] = [
  { key: 'name', label: 'Nome', required: true },
  { key: 'sport', label: 'Desporto' },
  { key: 'country', label: 'País' },
]

// Championships management page — list, create, edit, and delete competitions
export default function Championships() {
  const { data, isLoading } = useCompetitionsWithCounts()
  const patchMutation = usePatchCompetition()
  const deleteMutation = useDeleteCompetition()
  const createMutation = usePostCompetition()

  const [editTarget, setEditTarget] = useState<Competition | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  // Stores inline delete errors keyed by entity ID
  const [deleteErrors, setDeleteErrors] = useState<Record<string, string>>({})

  // Removes the inline error for the given entity ID
  const clearDeleteError = (id: string) =>
    setDeleteErrors(prev => {
      const next = { ...prev }
      delete next[id]
      return next
    })

  // Opens the edit modal and resets any stale patch error
  const openEdit = (comp: Competition) => {
    patchMutation.reset()
    setEditTarget(comp)
  }

  // Opens the create modal and resets any stale create error
  const openCreate = () => {
    createMutation.reset()
    setIsCreating(true)
  }

  // Saves via patch or post depending on modal mode
  const handleSave = (values: Record<string, string>) => {
    if (isCreating) {
      createMutation.mutate(
        { name: values.name, sport: values.sport ?? '', country: values.country ?? '' },
        { onSuccess: () => setIsCreating(false) },
      )
    } else if (editTarget) {
      patchMutation.mutate(
        { id: editTarget.ID, data: { name: values.name, sport: values.sport, country: values.country } },
        { onSuccess: () => setEditTarget(null) },
      )
    }
  }

  // Prompts confirmation and calls delete; shows inline error on failure
  const handleDelete = (id: string) => {
    if (!window.confirm('Tem certeza?')) return
    clearDeleteError(id)
    deleteMutation.mutate(id, {
      onError: (err: Error) =>
        setDeleteErrors(prev => ({ ...prev, [id]: err.message })),
    })
  }

  const modalError = isCreating
    ? (createMutation.error?.message ?? null)
    : (patchMutation.error?.message ?? null)

  const modalLoading = isCreating ? createMutation.isPending : patchMutation.isPending

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>🏆 Campeonatos</h1>
        <button className={styles.newBtn} onClick={openCreate}>+ New</button>
      </div>

      {isLoading ? (
        <p className={styles.loading}>A carregar...</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Desporto</th>
              <th>País</th>
              <th>Apostas</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {data.map(({ entity, count }) => (
              <React.Fragment key={entity.ID}>
                <tr>
                  <td>{entity.name}</td>
                  <td>{entity.sport}</td>
                  <td>{entity.country}</td>
                  <td>
                    <Link to={`/?championship=${entity.ID}`}>{count} aposta(s) →</Link>
                  </td>
                  <td className={styles.actions}>
                    <button
                      className={styles.editBtn}
                      onClick={() => openEdit(entity)}
                    >
                      Edit
                    </button>
                    <button
                      className={styles.deleteBtn}
                      disabled={count === undefined || count > 0 || deleteMutation.isPending}
                      title={
                        count > 0
                          ? `Não é possível apagar: ${count} aposta(s) vinculada(s)`
                          : 'Apagar'
                      }
                      onClick={() => handleDelete(entity.ID)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
                {deleteErrors[entity.ID] && (
                  <tr className={styles.errorRow}>
                    <td colSpan={5}>
                      <span className={styles.inlineError}>{deleteErrors[entity.ID]}</span>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      )}

      {(editTarget !== null || isCreating) && (
        <EntityEditModal
          title={isCreating ? 'Novo Campeonato' : 'Editar Campeonato'}
          fields={FIELDS}
          initialValues={
            isCreating
              ? { name: '', sport: '', country: '' }
              : {
                  name: editTarget!.name ?? '',
                  sport: editTarget!.sport ?? '',
                  country: editTarget!.country ?? '',
                }
          }
          onSave={handleSave}
          onClose={() => { setEditTarget(null); setIsCreating(false) }}
          isLoading={modalLoading}
          error={modalError}
        />
      )}
    </div>
  )
}
