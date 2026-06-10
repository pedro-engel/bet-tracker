import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '../hooks/useUser'
import { useReferenceData } from '../hooks/useReferenceData'
import { useCreateBet } from '../hooks/useMutations'
import { usePostBookmaker, usePostTipster } from '../hooks/useMutations'
import type { BetType, BetDirection, Bookmaker, Tipster } from '../api/types'
import Input from '../components/Input'
import SelectInput from '../components/SelectInput'
import Button from '../components/Button'
import SelectionForm, { type SelectionData } from '../components/SelectionForm'
import InlineCreateForm from '../components/InlineCreateForm'
import styles from './CreateBet.module.css'

const EMPTY_SELECTION: SelectionData = {
  sport: '',
  marketType: '',
  pick: '',
  odds: '',
  matchId: '',
  competitionId: '',
  description: '',
}

// Returns the current local datetime formatted for datetime-local inputs
function nowLocal() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

// Multi-step form to create a new bet with dynamic selections
export default function CreateBet() {
  const navigate = useNavigate()
  const { userId, bankrolls } = useUser()
  const { bookmakers: remoteBookmakers, tipsters: remoteTipsters } = useReferenceData()
  const createBetMutation = useCreateBet()
  const postBookmaker = usePostBookmaker()
  const postTipster = usePostTipster()

  const [betType, setBetType] = useState<BetType>('SINGLE')
  const [betDirection, setBetDirection] = useState<BetDirection>('BACK')
  const [bookmarkerId, setBookmakerId] = useState('')
  const [tipsterId, setTipsterId] = useState('')
  const [bankrollId, setBankrollId] = useState('')
  const [stake, setStake] = useState('')
  const [placedAt, setPlacedAt] = useState(nowLocal())
  const [notes, setNotes] = useState('')
  const [selections, setSelections] = useState<SelectionData[]>([{ ...EMPTY_SELECTION }])
  const [localBookmakers, setLocalBookmakers] = useState<Bookmaker[]>([])
  const [localTipsters, setLocalTipsters] = useState<Tipster[]>([])
  const [errors, setErrors] = useState<string[]>([])

  const allBookmakers = [...remoteBookmakers, ...localBookmakers]
  const allTipsters = [...remoteTipsters, ...localTipsters]

  // Auto-select Pedro Engel tipster on mount
  useEffect(() => {
    const pedro = allTipsters.find(t => t.name.toLowerCase().includes('pedro'))
    if (pedro && !tipsterId) setTipsterId(pedro.ID)
  }, [remoteTipsters.length])

  // Auto-select first bankroll
  useEffect(() => {
    if (bankrolls.length > 0 && !bankrollId) setBankrollId(bankrolls[0].ID)
  }, [bankrolls.length])

  const addSelection = () => setSelections(prev => [...prev, { ...EMPTY_SELECTION }])
  const removeSelection = (i: number) => setSelections(prev => prev.filter((_, idx) => idx !== i))
  const updateSelection = (i: number, data: SelectionData) =>
    setSelections(prev => prev.map((s, idx) => idx === i ? data : s))

  // Returns a list of validation error messages; empty array means valid
  const validate = () => {
    const errs: string[] = []
    if (!bookmarkerId) errs.push('Bookmaker is required')
    if (!bankrollId) errs.push('Bankroll is required')
    if (!stake || parseFloat(stake) <= 0) errs.push('Stake must be greater than 0')
    selections.forEach((s, i) => {
      if (!s.pick.trim()) errs.push(`Selection ${i + 1}: Pick is required`)
      if (!s.odds || parseFloat(s.odds) < 1) errs.push(`Selection ${i + 1}: Odds must be ≥ 1`)
    })
    return errs
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validate()
    if (errs.length) { setErrors(errs); return }
    setErrors([])

    await createBetMutation.mutateAsync({
      userID: userId!,
      bankrollID: bankrollId,
      tipsterID: tipsterId || undefined,
      bookmakerID: bookmarkerId,
      betType,
      betDirection,
      stake: parseFloat(stake),
      placedAt: new Date(placedAt).toISOString(),
      notes: notes || undefined,
      selections: selections.map(s => ({
        matchID: s.matchId || undefined,
        competitionID: s.competitionId || undefined,
        description: s.description || undefined,
        sport: s.sport || 'Football',
        marketType: s.marketType || 'Match Winner',
        pick: s.pick,
        odds: parseFloat(s.odds),
      })),
    })
    navigate('/')
  }

  const minSelections = betType === 'SINGLE' ? 1 : 2

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1 className={styles.title}>NEW BET</h1>
        <Button variant="ghost" size="sm" onClick={() => navigate('/')}>← BACK</Button>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.formBody}>
          {/* Step indicator */}
          <div className={styles.stepIndicator}>
            <div className={styles.stepNum}>01</div>
            <div className={styles.stepLabel}>BET DETAILS</div>
            <div className={styles.stepDivider} />
            <div className={styles.stepNum}>02</div>
            <div className={styles.stepLabel}>SELECTIONS</div>
          </div>

          {/* Step 1 — Bet header */}
          <div className={styles.section}>
            <div className={styles.sectionLabel}>01 — BET DETAILS</div>
            <div className={styles.grid2}>
              <SelectInput label="Type *" value={betType} onChange={e => setBetType(e.target.value as BetType)}>
                <option value="SINGLE">SINGLE</option>
                <option value="MULTIPLE">MULTIPLE</option>
                <option value="SYSTEM">SYSTEM</option>
              </SelectInput>
              <SelectInput label="Direction *" value={betDirection} onChange={e => setBetDirection(e.target.value as BetDirection)}>
                <option value="BACK">BACK</option>
                <option value="LAY">LAY</option>
              </SelectInput>
            </div>

            <div className={styles.fieldGroup}>
              <SelectInput label="Bookmaker *" value={bookmarkerId} onChange={e => setBookmakerId(e.target.value)}>
                <option value="">Select bookmaker</option>
                {allBookmakers.map(b => <option key={b.ID} value={b.ID}>{b.name}</option>)}
              </SelectInput>
              <InlineCreateForm trigger="+ NEW BOOKMAKER" title="NEW BOOKMAKER">
                {(close) => (
                  <div className={styles.inlineForm}>
                    <Input
                      label="Name"
                      placeholder="Bet365"
                      autoFocus
                      onKeyDown={async (e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          const val = (e.target as HTMLInputElement).value.trim()
                          if (!val) return
                          const bk = await postBookmaker.mutateAsync(val)
                          setLocalBookmakers(prev => [...prev, bk])
                          setBookmakerId(bk.ID)
                          close()
                        }
                      }}
                    />
                    <span className={styles.inlineHint}>Press Enter to save</span>
                  </div>
                )}
              </InlineCreateForm>
            </div>

            <div className={styles.fieldGroup}>
              <SelectInput label="Tipster" value={tipsterId} onChange={e => setTipsterId(e.target.value)}>
                <option value="">No tipster</option>
                {allTipsters.map(t => <option key={t.ID} value={t.ID}>{t.name}</option>)}
              </SelectInput>
              <InlineCreateForm trigger="+ NEW TIPSTER" title="NEW TIPSTER">
                {(close) => (
                  <div className={styles.inlineForm}>
                    <Input
                      label="Name"
                      placeholder="Pedro Engel"
                      autoFocus
                      onKeyDown={async (e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          const val = (e.target as HTMLInputElement).value.trim()
                          if (!val) return
                          const tp = await postTipster.mutateAsync(val)
                          setLocalTipsters(prev => [...prev, tp])
                          setTipsterId(tp.ID)
                          close()
                        }
                      }}
                    />
                    <span className={styles.inlineHint}>Press Enter to save</span>
                  </div>
                )}
              </InlineCreateForm>
            </div>

            <SelectInput label="Bankroll *" value={bankrollId} onChange={e => setBankrollId(e.target.value)}>
              <option value="">Select bankroll</option>
              {bankrolls.map(b => <option key={b.ID} value={b.ID}>{b.name} ({b.currency})</option>)}
            </SelectInput>

            <div className={styles.grid2}>
              <Input label="Stake *" type="number" step="0.01" min="0.01" value={stake} onChange={e => setStake(e.target.value)} placeholder="100.00" />
              <Input label="Placed At *" type="datetime-local" value={placedAt} onChange={e => setPlacedAt(e.target.value)} />
            </div>

            <div>
              <label className={styles.textareaLabel}>NOTES</label>
              <textarea
                className={styles.textarea}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Optional notes..."
                rows={2}
              />
            </div>
          </div>

          {/* Step 2 — Selections */}
          <div className={styles.section}>
            <div className={styles.sectionLabel}>02 — SELECTIONS</div>

            <div className={styles.selections}>
              {selections.map((sel, i) => (
                <SelectionForm
                  key={i}
                  index={i}
                  data={sel}
                  onChange={(d) => updateSelection(i, d)}
                  onRemove={() => removeSelection(i)}
                  showRemove={selections.length > minSelections}
                />
              ))}
            </div>

            {betType !== 'SINGLE' && (
              <Button variant="ghost" size="sm" onClick={addSelection} type="button">
                + ADD SELECTION
              </Button>
            )}
          </div>
        </div>

        {errors.length > 0 && (
          <div className={styles.errors}>
            {errors.map((e, i) => <div key={i} className={styles.errorItem}>{e}</div>)}
          </div>
        )}

        <div className={styles.submitRow}>
          <Button variant="ghost" onClick={() => navigate('/')} type="button">CANCEL</Button>
          <Button variant="primary" size="md" type="submit" disabled={createBetMutation.isPending || !userId}>
            {createBetMutation.isPending ? 'SAVING...' : 'CREATE BET'}
          </Button>
        </div>
      </form>
    </div>
  )
}
