import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useBet } from '../hooks/useBet'
import { useReferenceData } from '../hooks/useReferenceData'
import { useUser } from '../hooks/useUser'
import { patchBet, patchSelection, postSelection, deleteSelection } from '../api/mutations'
import { useDeleteBet } from '../hooks/useMutations'
import type { BetResult, Selection } from '../api/types'
import SelectInput from '../components/SelectInput'
import Input from '../components/Input'
import Button from '../components/Button'
import StatusPill from '../components/StatusPill'
import SelectionForm, { type SelectionData } from '../components/SelectionForm'
import styles from './UpdateBet.module.css'

const SETTLE_RESULTS: BetResult[] = ['PENDING', 'WIN', 'LOSS', 'VOID', 'HALF_WIN', 'HALF_LOSS', 'CANCELLED']

interface LocalSelection extends SelectionData {
  _id?: string
  _deleted?: boolean
  result: BetResult
}

// Converts API Selection to local editable form state
function selToLocal(s: Selection): LocalSelection {
  return {
    _id: s.ID,
    _deleted: false,
    result: s.result,
    sportId: s.sport_ID ?? '',
    marketId: s.market_ID ?? '',
    pick: s.pick,
    odds: String(s.odds),
    matchId: s.match_ID ?? '',
    competitionId: s.competition_ID ?? '',
    description: s.description ?? '',
  }
}

// Update Bet page — load existing bet, edit header + selections, save via PATCH/DELETE/POST
export default function UpdateBet() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: bet, isLoading, isError } = useBet(id)
  const { bookmakers, tipsters } = useReferenceData()
  const { bankrolls } = useUser()
  const deleteBet = useDeleteBet()

  const [bookmarkerId, setBookmakerId] = useState('')
  const [tipsterId, setTipsterId] = useState('')
  const [bankrollId, setBankrollId] = useState('')
  const [stake, setStake] = useState('')
  const [placedAt, setPlacedAt] = useState('')
  const [notes, setNotes] = useState('')
  const [selections, setSelections] = useState<LocalSelection[]>([])
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<string[]>([])

  // Pre-fill form when bet data loads
  useEffect(() => {
    if (!bet) return
    setBookmakerId(bet.bookmaker_ID ?? bet.bookmaker?.ID ?? '')
    setTipsterId(bet.tipster_ID ?? bet.tipster?.ID ?? '')
    setBankrollId(bet.bankroll_ID ?? bet.bankroll?.ID ?? '')
    setStake(String(bet.stake))
    // Format for datetime-local input
    const d = new Date(bet.placedAt)
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    setPlacedAt(d.toISOString().slice(0, 16))
    setNotes(bet.notes ?? '')
    setSelections((bet.selections ?? []).map(selToLocal))
  }, [bet?.ID])

  const addSelection = () =>
    setSelections(prev => [
      ...prev,
      {
        _id: undefined,
        _deleted: false,
        result: 'PENDING',
        sportId: '',
        marketId: '',
        pick: '',
        odds: '',
        matchId: '',
        competitionId: '',
        description: '',
      },
    ])

  const removeSelection = (i: number) =>
    setSelections(prev =>
      prev.map((s, idx) =>
        idx === i ? { ...s, _deleted: true } : s
      )
    )

  const updateSelection = (i: number, data: SelectionData) =>
    setSelections(prev =>
      prev.map((s, idx) =>
        idx === i ? { ...s, ...data } : s
      )
    )

  const setSelectionResult = (i: number, result: BetResult) =>
    setSelections(prev =>
      prev.map((s, idx) => (idx === i ? { ...s, result } : s))
    )

  const settleAllWin = () =>
    setSelections(prev =>
      prev.map(s => ({ ...s, result: 'WIN' as BetResult }))
    )

  const validate = () => {
    const errs: string[] = []
    if (!bookmarkerId) errs.push('Bookmaker is required')
    if (!stake || parseFloat(stake) <= 0) errs.push('Stake must be greater than 0')
    const active = selections.filter(s => !s._deleted)
    active.forEach((s, i) => {
      if (!s.pick.trim()) errs.push(`Selection ${i + 1}: Pick is required`)
      if (!s.odds || parseFloat(s.odds) < 1) errs.push(`Selection ${i + 1}: Odds must be ≥ 1`)
    })
    return errs
  }

  const handleSave = async () => {
    const errs = validate()
    if (errs.length) { setErrors(errs); return }
    setErrors([])
    setSaving(true)

    try {
      // 1. PATCH bet header
      await patchBet(id!, {
        bookmaker_ID: bookmarkerId,
        tipster_ID: tipsterId || undefined,
        bankroll_ID: bankrollId,
        stake: parseFloat(stake),
        placedAt: new Date(placedAt).toISOString(),
        notes: notes || undefined,
      })

      // 2. Handle selections in parallel
      const toDelete = selections.filter(s => s._deleted && s._id)
      const toUpdate = selections.filter(s => !s._deleted && s._id)
      const toCreate = selections.filter(s => !s._deleted && !s._id)

      await Promise.all([
        ...toDelete.map(s => deleteSelection(s._id!)),
        ...toUpdate.map(s =>
          patchSelection(s._id!, {
            match_ID: s.matchId || undefined,
            competition_ID: s.competitionId || undefined,
            description: s.description || undefined,
            sport_ID: s.sportId || undefined,
            market_ID: s.marketId || undefined,
            pick: s.pick,
            odds: parseFloat(s.odds),
            result: s.result,
          } as Partial<Selection>)
        ),
        ...toCreate.map(s =>
          postSelection({
            bet_ID: id!,
            match_ID: s.matchId || undefined,
            competition_ID: s.competitionId || undefined,
            description: s.description || undefined,
            sport_ID: s.sportId || undefined,
            market_ID: s.marketId || undefined,
            pick: s.pick,
            odds: parseFloat(s.odds),
          } as any)
        ),
      ])

      queryClient.invalidateQueries({ queryKey: ['bets'] })
      queryClient.invalidateQueries({ queryKey: ['bet', id] })
      navigate('/')
    } catch (err) {
      setErrors([(err as Error).message])
    } finally {
      setSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className={styles.state}>
        <span className={styles.stateText}>LOADING BET...</span>
      </div>
    )
  }

  if (isError || !bet) {
    return (
      <div className={styles.state}>
        <span className={styles.stateError}>BET NOT FOUND</span>
        <Button variant="ghost" size="sm" onClick={() => navigate('/')}>← BACK TO LIST</Button>
      </div>
    )
  }

  const activeSelections = selections.filter(s => !s._deleted)

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.title}>EDIT BET</h1>
          <div className={styles.betMeta}>
            <span>{bet.betType}</span>
            <span className={styles.dot}>·</span>
            <StatusPill result={bet.result} />
            <span className={styles.dot}>·</span>
            <span className={styles.metaId}>{bet.ID.slice(0, 8)}...</span>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => navigate('/')}>← BACK</Button>
      </div>

      <div className={styles.body}>
        {/* Header fields */}
        <div className={styles.section}>
          <div className={styles.sectionLabel}>BET DETAILS</div>
          <div>
            <SelectInput label="Bookmaker *" value={bookmarkerId} onChange={e => setBookmakerId(e.target.value)}>
              <option value="">Select bookmaker</option>
              {bookmakers.map(b => <option key={b.ID} value={b.ID}>{b.name}</option>)}
            </SelectInput>
          </div>
          <div className={styles.grid2}>
            <SelectInput label="Tipster" value={tipsterId} onChange={e => setTipsterId(e.target.value)}>
              <option value="">No tipster</option>
              {tipsters.map(t => <option key={t.ID} value={t.ID}>{t.name}</option>)}
            </SelectInput>
            <SelectInput label="Bankroll" value={bankrollId} onChange={e => setBankrollId(e.target.value)}>
              <option value="">Select bankroll</option>
              {bankrolls.map(b => <option key={b.ID} value={b.ID}>{b.name}</option>)}
            </SelectInput>
          </div>
          <div className={styles.grid2}>
            <Input label="Stake *" type="number" step="0.01" min="0.01" value={stake} onChange={e => setStake(e.target.value)} />
            <Input label="Placed At" type="datetime-local" value={placedAt} onChange={e => setPlacedAt(e.target.value)} />
          </div>
          <div>
            <label className={styles.textareaLabel}>NOTES</label>
            <textarea
              className={styles.textarea}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
            />
          </div>
        </div>

        {/* Selections */}
        <div className={styles.section}>
          <div className={styles.sectionLabelRow}>
            <span className={styles.sectionLabel}>SELECTIONS</span>
            <Button variant="ghost" size="sm" onClick={settleAllWin} type="button">
              SETTLE ALL → WIN
            </Button>
          </div>

          <div className={styles.selections}>
            {selections.map((sel, i) => {
              if (sel._deleted) return null
              return (
                <div key={i} className={styles.selWrapper}>
                  <SelectionForm
                    index={activeSelections.indexOf(sel)}
                    data={sel}
                    onChange={(d) => updateSelection(i, d)}
                    onRemove={() => removeSelection(i)}
                    showRemove={activeSelections.length > 1}
                  />
                  <div className={styles.resultRow}>
                    <SelectInput
                      label="Result"
                      value={sel.result}
                      onChange={e => setSelectionResult(i, e.target.value as BetResult)}
                    >
                      {SETTLE_RESULTS.map(r => (
                        <option key={r} value={r}>{r.replace('_', ' ')}</option>
                      ))}
                    </SelectInput>
                    <div className={styles.resultPill}>
                      <StatusPill result={sel.result} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <Button variant="ghost" size="sm" onClick={addSelection} type="button">
            + ADD SELECTION
          </Button>
        </div>

        {errors.length > 0 && (
          <div className={styles.errors}>
            {errors.map((e, i) => <div key={i} className={styles.errorItem}>{e}</div>)}
          </div>
        )}

        <div className={styles.submitRow}>
          <Button variant="ghost" onClick={() => navigate('/')}>CANCEL</Button>
          <Button
            variant="danger"
            size="md"
            onClick={() => {
              if (window.confirm('Delete this bet and all its selections?')) {
                deleteBet.mutate(id!, { onSuccess: () => navigate('/') })
              }
            }}
          >
            DELETE BET
          </Button>
          <Button variant="primary" size="md" onClick={handleSave} disabled={saving}>
            {saving ? 'SAVING...' : 'SAVE CHANGES'}
          </Button>
        </div>
      </div>
    </div>
  )
}
