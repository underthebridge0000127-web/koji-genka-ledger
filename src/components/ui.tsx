import type { ReactNode } from 'react'
import type { ProjectStatus } from '../types'
import { pct, yen } from '../format'

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="閉じる">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`field${wide ? ' wide' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  )
}

const statusClass: Record<ProjectStatus, string> = {
  見積中: 's-est', 受注: 's-won', 施工中: 's-work', 完成: 's-done', 精算済: 's-closed',
}
export const StatusBadge = ({ status }: { status: ProjectStatus }) => (
  <span className={`badge ${statusClass[status]}`}>{status}</span>
)

export const Money = ({ v, signed }: { v: number; signed?: boolean }) => (
  <span className={`money${signed && v < 0 ? ' neg' : ''}`}>{yen(v)}</span>
)

export function Pct({ v, warnAbove, warnBelow }: { v: number | null; warnAbove?: number; warnBelow?: number }) {
  const warn = v !== null && ((warnAbove !== undefined && v > warnAbove) || (warnBelow !== undefined && v < warnBelow))
  return <span className={warn ? 'neg' : ''}>{pct(v)}</span>
}

export function Meter({ v }: { v: number | null }) {
  const w = v === null ? 0 : Math.min(1, v) * 100
  const cls = v === null ? '' : v > 1 ? 'over' : v > 0.9 ? 'warn' : ''
  return (
    <div className="meter" title={pct(v)}>
      <div className={`meter-bar ${cls}`} style={{ width: `${w}%` }} />
    </div>
  )
}

export function Kpi({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'neg' | 'pos' }) {
  return (
    <div className={`kpi ${tone ?? ''}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  )
}

export function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="bars">
      {data.map((d) => (
        <div className="bar-col" key={d.label} title={`${d.label}: ${yen(d.value)}`}>
          <div className="bar-val">{d.value ? `${(d.value / 10000).toFixed(0)}万` : ''}</div>
          <div className="bar-track">
            <div className="bar" style={{ height: `${(d.value / max) * 100}%` }} />
          </div>
          <div className="bar-label">{d.label}</div>
        </div>
      ))}
    </div>
  )
}
