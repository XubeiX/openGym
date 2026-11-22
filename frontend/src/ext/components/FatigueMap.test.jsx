// @vitest-environment happy-dom
// Home's "Dziś": the fatigue map, a tap on a muscle shows its % and when it is ready.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import FatigueMap from './FatigueMap.jsx'

const maps = vi.hoisted(() => [])
vi.mock('../../components/BodyMap.jsx', () => ({ default: props => { maps.push(props); return React.createElement('div') } }))

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root, host
afterEach(() => { act(() => root.unmount()); host.remove(); maps.length = 0 })

describe('FatigueMap', () => {
  it('shows the tapped muscle with its fatigue % and recovery time', () => {
    const now = Date.now()
    const sets = Array.from({ length: 8 }, () => ({ done: true, w: 80, r: 8, unit: 'kg', rir: 0 }))
    const S = { unit: 'kg', body: 'male', bodyweight: [], workouts: [{ id: 'w', d: new Date(now).toISOString().slice(0, 10), start: now - 3600e3, unit: 'kg', entries: [{ id: '1254', sets }] }] }
    host = document.createElement('div'); document.body.appendChild(host)
    root = createRoot(host)
    act(() => root.render(<FatigueMap S={S} />))
    const { load, onMuscle } = maps.at(-1)
    expect(load.chest).toBeGreaterThan(0.55)
    expect(host.querySelector('.fbar')).toBeNull()
    act(() => onMuscle('chest'))
    expect(host.textContent).toContain(Math.round(Math.min(1, load.chest) * 100) + '%')
    expect(host.querySelector('.fdetail').textContent).toMatch(/Ready .*\(/)
    act(() => onMuscle('chest'))
    expect(host.querySelector('.fdetail')).toBeNull()
  })
})
