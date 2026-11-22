import { useMemo, useState } from 'react'
import BodyMap from '../../components/BodyMap.jsx'
import { fatigueOf, LB_TO_KG } from '../../lib/recovery.js'
import { fatigueStateOf, fatigueRecoveryMs, fmtRecoveryIn, fmtReadyAt } from '../../lib/recovery-view.js'
import { activityStimuli } from '../../lib/activities.js'
import { lastBW } from '../../lib/history.js'
import { MUSCLE_NAME } from '../../lib/muscles.js'
import { t } from '../../lib/i18n.js'

// ponytail: copied from views/Stats.jsx (FATIGUE_LEVELS, FatigueBar). Stats is a lazy chunk, importing it here would pull
// the whole screen into Home's bundle; keep both in step when upstream changes them.
const FATIGUE_LEVELS = [
  { at: 0, level: 0 },
  { at: 0.15, level: 1 },
  { at: 0.25, level: 2 },
  { at: 0.4, level: 3 },
  { at: 0.55, level: 4, exclusive: true },
]

function FatigueBar({ value }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  const state = fatigueStateOf(value)
  const label = t(state === 'ready' ? 'Ready' : state === 'recovering' ? 'Recovering' : 'Fatigued')
  return <>
    <div className="fbarwrap">
      <div className="fbar" role="img" aria-label={`${t('Fatigue')}: ${pct}% · ${label}`}>
        <span className="zone ready" /><span className="zone recovering" /><span className="zone fatigued" />
      </div>
      <span className="knob" style={{ insetInlineStart: `clamp(0px, calc(${pct}% - 1.5px), calc(100% - 3px))` }} />
      <span className="fval" style={{ insetInlineStart: `clamp(16px, ${pct}%, calc(100% - 16px))` }}>{pct}%</span>
    </div>
    <div className="fends"><span>0%</span><span>100%</span></div>
    <div className="fzones">
      <span className="z ready">{t('Ready')}</span><span className="z recovering">{t('Recovering')}</span><span className="z fatigued">{t('Fatigued')}</span>
    </div>
  </>
}

// The Statystyki → Mięśnie → Zmęczenie map on Home's "Dziś": same model and shading; a tap on a
// muscle shows its fatigue % and when it is recovering / ready again. Local S only, no ptv4.
export default function FatigueMap({ S }) {
  const [sel, setSel] = useState(null)
  const now = Date.now()
  const fatigue = useMemo(() => {
    const bw = lastBW(S)
    const bodyweightKg = bw && bw.w > 0 ? (S.unit === 'lb' ? bw.w * LB_TO_KG : bw.w) : undefined
    return fatigueOf(S.workouts, now, { bodyweightKg, unit: S.unit, activities: activityStimuli(S, now) })
  }, [S.workouts, S.activities, S.activityRecovery, S.bodyweight, S.unit, Math.floor(now / 60000)]) // eslint-disable-line react-hooks/exhaustive-deps
  const value = sel ? (fatigue[sel] || 0) : 0
  const rec = sel ? fatigueRecoveryMs(value, sel) : {}
  return <div data-today-fatigue style={{ marginBottom: 10 }}>
    <BodyMap className="tappable hm-fatigue" load={fatigue} thresholds={FATIGUE_LEVELS} body={S.body} selected={sel} onMuscle={m => setSel(s => (s === m ? null : m))} />
    {sel ? <div className="fdetail" style={{ marginTop: 4 }}>
      <div className="fname"><b>{t(MUSCLE_NAME[sel])}</b></div>
      <FatigueBar value={value} />
      {rec.toRecoveringMs != null && <div className="small dim" style={{ marginTop: 6 }}>{t('Recovering {0}', fmtRecoveryIn(rec.toRecoveringMs))}</div>}
      {rec.toReadyMs != null
        ? <div className="small dim">{t('Ready {0}', fmtRecoveryIn(rec.toReadyMs))} ({fmtReadyAt(now + rec.toReadyMs, now)})</div>
        : <div className="small dim" style={{ marginTop: 6 }}>{t('Ready')}</div>}
    </div> : <div className="small muted" style={{ textAlign: 'center' }}>{t('Fatigue shows how recently each muscle was trained. High means rest.')}</div>}
  </div>
}
