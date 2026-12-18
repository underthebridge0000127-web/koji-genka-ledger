import { useState } from 'react'
import { useStore } from '../store'
import { COST_TYPES, type CostType } from '../types'
import { CostForm } from './CostForm'
import { CostTable } from './ProjectDetail'

export function CostsPage() {
  const { data } = useStore()
  const [adding, setAdding] = useState(false)
  const [projectId, setProjectId] = useState('')
  const [month, setMonth] = useState('')
  const [costType, setCostType] = useState<CostType | ''>('')
  const [vendorId, setVendorId] = useState('')
  const costs = data.costs.filter(
    (c) => (!projectId || c.projectId === projectId) && (!month || c.date.startsWith(month)) && (!costType || c.costType === costType) && (!vendorId || c.vendorId === vendorId),
  )
  return (
    <div className="page">
      <div className="page-head">
        <h2>原価入力・検索</h2>
        <button className="btn primary" onClick={() => setAdding(true)}>＋ 原価を入力</button>
      </div>
      <div className="filters">
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">すべての工事</option>
          {data.projects.map((p) => <option key={p.id} value={p.id}>{p.code} {p.name}</option>)}
        </select>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        <select value={costType} onChange={(e) => setCostType(e.target.value as CostType | '')}>
          <option value="">すべての区分</option>
          {COST_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
          <option value="">すべての取引先</option>
          {data.vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </div>
      <section className="card"><CostTable costs={costs} showProject /></section>
      {adding && <CostForm projectId={projectId || undefined} onClose={() => setAdding(false)} />}
    </div>
  )
}
