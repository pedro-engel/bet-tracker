import { useState } from 'react'
import { usePostCompetition } from '../hooks/useMutations'
import { useBankroll } from '../context/BankrollContext'
import Input from './Input'
import Button from './Button'
import styles from './InlineEntityForm.module.css'

interface Props {
  onCreated: (id: string, name: string) => void
  onCancel: () => void
}

// Inline form to create a new competition
export default function InlineCompetitionForm({ onCreated, onCancel }: Props) {
  const [form, setForm] = useState({ name: '', sport: '', country: '' })
  const mutation = usePostCompetition()
  const { activeBankroll } = useBankroll()

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [k]: e.target.value }))

  const submit = async () => {
    if (!form.name.trim() || !form.sport.trim() || !form.country.trim()) return
    const comp = await mutation.mutateAsync({
      name: form.name.trim(),
      sport: form.sport.trim(),
      country: form.country.trim(),
      bankrollId: activeBankroll!.ID,
    })
    onCreated(comp.ID, comp.name)
  }

  return (
    <div className={styles.form}>
      <Input label="Competition Name" value={form.name} onChange={set('name')} placeholder="Premier League" autoFocus />
      <Input label="Sport" value={form.sport} onChange={set('sport')} placeholder="Football" />
      <Input label="Country" value={form.country} onChange={set('country')} placeholder="England" />
      <div className={styles.formActions}>
        <Button variant="ghost" size="sm" onClick={onCancel} type="button">CANCEL</Button>
        <Button
          variant="primary"
          size="sm"
          onClick={submit}
          disabled={!form.name.trim() || !form.sport.trim() || mutation.isPending}
          type="button"
        >
          {mutation.isPending ? '...' : 'ADD COMPETITION'}
        </Button>
      </div>
      {mutation.isError && (
        <span className={styles.error}>{(mutation.error as Error).message}</span>
      )}
    </div>
  )
}
