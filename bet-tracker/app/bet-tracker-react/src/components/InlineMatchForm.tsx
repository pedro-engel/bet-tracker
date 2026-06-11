import { useState } from 'react'
import type { Team, Competition, Match } from '../api/types'
import { usePostMatch } from '../hooks/useMutations'
import { useReferenceData } from '../hooks/useReferenceData'
import { useBankroll } from '../context/BankrollContext'
import Input from './Input'
import SelectInput from './SelectInput'
import Button from './Button'
import InlineTeamForm from './InlineTeamForm'
import InlineCompetitionForm from './InlineCompetitionForm'
import styles from './InlineEntityForm.module.css'

interface Props {
  onCreated: (match: Match) => void
  onCancel: () => void
}

// Inline form to create a new match with nested inline team/competition creation
export default function InlineMatchForm({ onCreated, onCancel }: Props) {
  const { activeBankroll } = useBankroll()
  const { teams, competitions } = useReferenceData(activeBankroll?.ID)
  const mutation = usePostMatch()

  const [homeTeamId, setHomeTeamId] = useState('')
  const [awayTeamId, setAwayTeamId] = useState('')
  const [competitionId, setCompetitionId] = useState('')
  const [startTime, setStartTime] = useState('')
  const [localTeams, setLocalTeams] = useState<Team[]>([])
  const [localComps, setLocalComps] = useState<Competition[]>([])
  const [showNewHome, setShowNewHome] = useState(false)
  const [showNewAway, setShowNewAway] = useState(false)
  const [showNewComp, setShowNewComp] = useState(false)

  const allTeams = [...teams, ...localTeams]
  const allComps = [...competitions, ...localComps]

  const submit = async () => {
    if (!homeTeamId || !awayTeamId || !competitionId || !startTime) return
    const match = await mutation.mutateAsync({
      homeTeam_ID: homeTeamId,
      awayTeam_ID: awayTeamId,
      competition_ID: competitionId,
      startTime,
      bankrollId: activeBankroll!.ID,
    })
    onCreated(match)
  }

  const addTeam = (setter: (id: string) => void, showSetter: (v: boolean) => void) =>
    (id: string, name: string) => {
      setLocalTeams(prev => [...prev, { ID: id, name }])
      setter(id)
      showSetter(false)
    }

  return (
    <div className={styles.form}>
      <div className={styles.field}>
        <SelectInput
          label="Home Team"
          value={homeTeamId}
          onChange={e => setHomeTeamId(e.target.value)}
        >
          <option value="">Select home team</option>
          {allTeams.map(t => <option key={t.ID} value={t.ID}>{t.name}</option>)}
        </SelectInput>
        {!showNewHome && (
          <button type="button" className={styles.inlineTrigger}
            onClick={() => setShowNewHome(true)}>+ NEW TEAM</button>
        )}
        {showNewHome && (
          <InlineTeamForm
            onCreated={addTeam(setHomeTeamId, setShowNewHome)}
            onCancel={() => setShowNewHome(false)}
          />
        )}
      </div>

      <div className={styles.field}>
        <SelectInput
          label="Away Team"
          value={awayTeamId}
          onChange={e => setAwayTeamId(e.target.value)}
        >
          <option value="">Select away team</option>
          {allTeams.map(t => <option key={t.ID} value={t.ID}>{t.name}</option>)}
        </SelectInput>
        {!showNewAway && (
          <button type="button" className={styles.inlineTrigger}
            onClick={() => setShowNewAway(true)}>+ NEW TEAM</button>
        )}
        {showNewAway && (
          <InlineTeamForm
            onCreated={addTeam(setAwayTeamId, setShowNewAway)}
            onCancel={() => setShowNewAway(false)}
          />
        )}
      </div>

      <div className={styles.field}>
        <SelectInput
          label="Competition"
          value={competitionId}
          onChange={e => setCompetitionId(e.target.value)}
        >
          <option value="">Select competition</option>
          {allComps.map(c => <option key={c.ID} value={c.ID}>{c.name}</option>)}
        </SelectInput>
        {!showNewComp && (
          <button type="button" className={styles.inlineTrigger}
            onClick={() => setShowNewComp(true)}>+ NEW COMPETITION</button>
        )}
        {showNewComp && (
          <InlineCompetitionForm
            onCreated={(id, name) => {
              setLocalComps(prev => [...prev, { ID: id, name, sport: '', country: '' }])
              setCompetitionId(id)
              setShowNewComp(false)
            }}
            onCancel={() => setShowNewComp(false)}
          />
        )}
      </div>

      <Input
        label="Match Date/Time"
        type="datetime-local"
        value={startTime}
        onChange={e => setStartTime(e.target.value)}
      />

      <div className={styles.formActions}>
        <Button variant="ghost" size="sm" onClick={onCancel} type="button">CANCEL</Button>
        <Button
          variant="primary"
          size="sm"
          onClick={submit}
          disabled={!homeTeamId || !awayTeamId || !competitionId || !startTime || mutation.isPending}
          type="button"
        >
          {mutation.isPending ? '...' : 'ADD MATCH'}
        </Button>
      </div>
    </div>
  )
}
