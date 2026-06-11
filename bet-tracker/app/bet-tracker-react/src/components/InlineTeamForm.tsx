import { useState } from 'react'
import { usePostTeam } from '../hooks/useMutations'
import { useBankroll } from '../context/BankrollContext'
import Input from './Input'
import Button from './Button'
import styles from './InlineEntityForm.module.css'

interface Props {
  onCreated: (id: string, name: string) => void
  onCancel: () => void
}

// Inline form to create a new team and immediately select it
export default function InlineTeamForm({ onCreated, onCancel }: Props) {
  const [name, setName] = useState('')
  const mutation = usePostTeam()
  const { activeBankroll } = useBankroll()

  const submit = async () => {
    if (!name.trim()) return
    const team = await mutation.mutateAsync({ name: name.trim(), bankrollId: activeBankroll!.ID })
    onCreated(team.ID, team.name)
  }

  return (
    <div className={styles.form}>
      <Input
        label="Team Name"
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="e.g. Real Madrid"
        autoFocus
      />
      <div className={styles.formActions}>
        <Button variant="ghost" size="sm" onClick={onCancel} type="button">CANCEL</Button>
        <Button
          variant="primary"
          size="sm"
          onClick={submit}
          disabled={!name.trim() || mutation.isPending}
          type="button"
        >
          {mutation.isPending ? '...' : 'ADD TEAM'}
        </Button>
      </div>
      {mutation.isError && (
        <span className={styles.error}>{(mutation.error as Error).message}</span>
      )}
    </div>
  )
}
