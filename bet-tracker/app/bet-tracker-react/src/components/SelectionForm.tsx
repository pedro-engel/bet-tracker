import { useState } from 'react'
import type { Match, Competition, Sport, MarketType } from '../api/types'
import { useReferenceData } from '../hooks/useReferenceData'
import { usePostSport, usePostMarketType } from '../hooks/useMutations'
import Input from './Input'
import SelectInput from './SelectInput'
import Button from './Button'
import InlineMatchForm from './InlineMatchForm'
import InlineCompetitionForm from './InlineCompetitionForm'
import styles from './SelectionForm.module.css'

export interface SelectionData {
  sportId: string
  marketTypeId: string
  pick: string
  odds: string
  matchId: string
  competitionId: string
  description: string
}

interface Props {
  index: number
  data: SelectionData
  onChange: (data: SelectionData) => void
  onRemove?: () => void
  showRemove?: boolean
}

// Single selection form card with inline match and competition creation
export default function SelectionForm({ index, data, onChange, onRemove, showRemove }: Props) {
  const { matches, competitions, sports, marketTypes } = useReferenceData()
  const postSport = usePostSport()
  const postMarketType = usePostMarketType()

  const [localMatches, setLocalMatches] = useState<Match[]>([])
  const [localComps, setLocalComps] = useState<Competition[]>([])
  const [localSports, setLocalSports] = useState<Sport[]>([])
  const [localMarketTypes, setLocalMarketTypes] = useState<MarketType[]>([])

  const [showNewMatch, setShowNewMatch] = useState(false)
  const [showNewComp, setShowNewComp] = useState(false)
  const [showNewSport, setShowNewSport] = useState(false)
  const [showNewMarketType, setShowNewMarketType] = useState(false)

  const [newSportName, setNewSportName] = useState('')
  const [newMarketTypeName, setNewMarketTypeName] = useState('')

  const allMatches = [...matches, ...localMatches]
  const allComps = [...competitions, ...localComps]
  const allSports = [...sports, ...localSports]
  const allMarketTypes = [...marketTypes, ...localMarketTypes]

  const set = (k: keyof SelectionData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onChange({ ...data, [k]: e.target.value })

  const handleAddSport = async () => {
    const name = newSportName.trim()
    if (!name) return
    const created = await postSport.mutateAsync(name)
    setLocalSports(prev => [...prev, created])
    onChange({ ...data, sportId: created.ID })
    setNewSportName('')
    setShowNewSport(false)
  }

  const handleAddMarketType = async () => {
    const name = newMarketTypeName.trim()
    if (!name) return
    const created = await postMarketType.mutateAsync(name)
    setLocalMarketTypes(prev => [...prev, created])
    onChange({ ...data, marketTypeId: created.ID })
    setNewMarketTypeName('')
    setShowNewMarketType(false)
  }

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <span className={styles.cardIndex}>{String(index + 1).padStart(2, '0')}</span>
        <span className={styles.cardTitle}>SELECTION</span>
        {showRemove && (
          <Button variant="danger" size="sm" onClick={onRemove} type="button">
            REMOVE
          </Button>
        )}
      </div>

      <div className={styles.grid}>
        <div className={styles.field}>
          <SelectInput label="Sport *" value={data.sportId} onChange={set('sportId')}>
            <option value="">Select sport</option>
            {allSports.map(s => <option key={s.ID} value={s.ID}>{s.name}</option>)}
          </SelectInput>
          {!showNewSport && (
            <button type="button" className={styles.inlineTrigger}
              onClick={() => setShowNewSport(true)}>+ NEW SPORT</button>
          )}
          {showNewSport && (
            <div className={styles.inlinePanel}>
              <Input
                label="Sport name"
                value={newSportName}
                onChange={e => setNewSportName(e.target.value)}
                placeholder="e.g. Tennis"
                autoFocus
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddSport() } }}
              />
              <div className={styles.inlineActions}>
                <button type="button" className={styles.inlineTrigger} onClick={handleAddSport}>
                  SAVE
                </button>
                <button type="button" className={styles.inlineCancel}
                  onClick={() => { setShowNewSport(false); setNewSportName('') }}>
                  CANCEL
                </button>
              </div>
            </div>
          )}
        </div>

        <div className={styles.field}>
          <SelectInput label="Market Type *" value={data.marketTypeId} onChange={set('marketTypeId')}>
            <option value="">Select market</option>
            {allMarketTypes.map(m => <option key={m.ID} value={m.ID}>{m.name}</option>)}
          </SelectInput>
          {!showNewMarketType && (
            <button type="button" className={styles.inlineTrigger}
              onClick={() => setShowNewMarketType(true)}>+ NEW MARKET TYPE</button>
          )}
          {showNewMarketType && (
            <div className={styles.inlinePanel}>
              <Input
                label="Market type name"
                value={newMarketTypeName}
                onChange={e => setNewMarketTypeName(e.target.value)}
                placeholder="e.g. Asian Handicap"
                autoFocus
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddMarketType() } }}
              />
              <div className={styles.inlineActions}>
                <button type="button" className={styles.inlineTrigger} onClick={handleAddMarketType}>
                  SAVE
                </button>
                <button type="button" className={styles.inlineCancel}
                  onClick={() => { setShowNewMarketType(false); setNewMarketTypeName('') }}>
                  CANCEL
                </button>
              </div>
            </div>
          )}
        </div>

        <Input label="Pick *" value={data.pick} onChange={set('pick')} placeholder="Home Win" />
        <Input label="Odds *" type="number" step="0.01" min="1" value={data.odds} onChange={set('odds')} placeholder="2.10" />
      </div>

      <div className={styles.field}>
        <SelectInput
          label="Match (optional)"
          value={data.matchId}
          onChange={e => onChange({ ...data, matchId: e.target.value, competitionId: '' })}
        >
          <option value="">No match</option>
          {allMatches.map(m => (
            <option key={m.ID} value={m.ID}>
              {m.homeTeam?.name ?? '?'} vs {m.awayTeam?.name ?? '?'}
              {m.startTime ? ` (${new Date(m.startTime).toLocaleDateString()})` : ''}
            </option>
          ))}
        </SelectInput>
        {!showNewMatch && (
          <button type="button" className={styles.inlineTrigger}
            onClick={() => setShowNewMatch(true)}>+ NEW MATCH</button>
        )}
        {showNewMatch && (
          <div className={styles.inlinePanel}>
            <InlineMatchForm
              onCreated={(match) => {
                setLocalMatches(prev => [...prev, match])
                onChange({ ...data, matchId: match.ID, competitionId: '' })
                setShowNewMatch(false)
              }}
              onCancel={() => setShowNewMatch(false)}
            />
          </div>
        )}
      </div>

      <div className={styles.field}>
        <SelectInput
          label="Competition (optional)"
          value={data.competitionId}
          onChange={e => onChange({ ...data, competitionId: e.target.value, matchId: '' })}
          disabled={!!data.matchId}
        >
          <option value="">No competition</option>
          {allComps.map(c => <option key={c.ID} value={c.ID}>{c.name}</option>)}
        </SelectInput>
        {!showNewComp && !data.matchId && (
          <button type="button" className={styles.inlineTrigger}
            onClick={() => setShowNewComp(true)}>+ NEW COMPETITION</button>
        )}
        {showNewComp && (
          <div className={styles.inlinePanel}>
            <InlineCompetitionForm
              onCreated={(id, name) => {
                setLocalComps(prev => [...prev, { ID: id, name, sport: '', country: '' }])
                onChange({ ...data, competitionId: id, matchId: '' })
                setShowNewComp(false)
              }}
              onCancel={() => setShowNewComp(false)}
            />
          </div>
        )}
      </div>

      <Input
        label="Description (optional)"
        value={data.description}
        onChange={set('description')}
        placeholder="e.g. Top scorer — Haaland"
      />
    </div>
  )
}
