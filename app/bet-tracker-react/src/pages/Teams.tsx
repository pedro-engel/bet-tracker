import React, { useState } from 'react'
import { useTeamsWithMatchCounts } from '../hooks/useManagementData'
import {
  usePatchTeam,
  useDeleteTeam,
  usePostTeam,
} from '../hooks/useMutations'
import EntityEditModal, { type FieldConfig } from '../components/EntityEditModal'
import type { Team } from '../api/types'
import styles from './Teams.module.css'

// Fields for the create/edit modal
const FIELDS: FieldConfig[] = [
  { key: 'name', label: 'Nome', required: true },
]

// Teams management page — list, create, edit, and delete teams
export default function Teams() {
  const { data, isLoading } = useTeamsWithMatchCounts()
  const patchMutation = usePatchTeam()
  const deleteMutation = useDeleteTeam()
  const createMutation = usePostTeam()

  const [editTarget, setEditTarget] = useState<Team | null>(null)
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
  const openEdit = (team: Team) => {
    patchMutation.reset()
    setEditTarget(team)
  }

  // Opens the create modal and resets any stale create error
  const openCreate = () => {
    createMutation.reset()
    setIsCreating(true)
  }

  // Saves via patch or post depending on modal mode
  const handleSave = (values: Record<string, string>) => {
    if (isCreating) {
      createMutation.mutate(values.name, {
        onSuccess: () => setIsCreating(false),
      })
    } else if (editTarget) {
      patchMutation.mutate(
        { id: editTarget.ID, data: { name: values.name } },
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
        <h1 className={styles.title}>⚽ Equipas</h1>
        <button className={styles.newBtn} onClick={openCreate}>+ New</button>
      </div>

      {isLoading ? (
        <p className={styles.loading}>A carregar...</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Partidas</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {data.map(({ entity, count }) => (
              <React.Fragment key={entity.ID}>
                <tr>
                  <td>{entity.name}</td>
                  <td>{count} partida(s)</td>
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
                          ? `Não é possível apagar: ${count} partida(s) vinculada(s)`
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
                    <td colSpan={3}>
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
          title={isCreating ? 'Nova Equipa' : 'Editar Equipa'}
          fields={FIELDS}
          initialValues={isCreating ? { name: '' } : { name: editTarget!.name ?? '' }}
          onSave={handleSave}
          onClose={() => { setEditTarget(null); setIsCreating(false) }}
          isLoading={modalLoading}
          error={modalError}
        />
      )}
    </div>
  )
}
