import { useState } from 'react'
import { Field, Modal } from '../components/ui'
import { newId, today, yen } from '../format'
import { useStore } from '../store'
import { COST_TYPES, WORK_TYPES, type CostEntry } from '../types'

export function CostForm({ initial, projectId, onClose }: { initial?: CostEntry; projectId?: string; onClose: () => void }) {
  const { data, upsert } = useStore()
  const [c, setC] = useState<CostEntry>(
    initial ?? {
      id: newId(), projectId: projectId ?? data.projects.find((p) => p.status === '施工中')?.id ?? data.projects[0]?.id ?? '',
      date: today(), workType: WORK_TYPES[0], costType: '材料費', vendorId: '', description: '', quantity: 1, unit: '式', unitPrice: 0, amount: 0,
    },
  )
  const set = <K extends keyof CostEntry>(k: K, v: CostEntry[K]) => {
    const n = { ...c, [k]: v }
    if (k === 'quantity' || k === 'unitPrice') n.amount = Math.round(n.quantity * n.unitPrice)
    if (k === 'vendorId') {
      const v2 = data.vendors.find((x) => x.id === v)
      if (v2) n.costType = v2.category
    }
    setC(n)
  }
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    upsert('costs', c)
    onClose()
  }
  return (
    <Modal title={initial ? '原価の編集' : '原価の入力'} onClose={onClose}>
      <form onSubmit={save} className="form-grid">
        <Field label="工事" wide>
          <select required value={c.projectId} onChange={(e) => set('projectId', e.target.value)} disabled={!!projectId && !initial}>
            {data.projects.map((p) => <option key={p.id} value={p.id}>{p.code} {p.name}</option>)}
          </select>
        </Field>
        <Field label="日付"><input type="date" required value={c.date} onChange={(e) => set('date', e.target.value)} /></Field>
        <Field label="取引先">
          <select value={c.vendorId} onChange={(e) => set('vendorId', e.target.value)}>
            <option value="">（未指定）</option>
            {data.vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </Field>
        <Field label="工種">
          <select value={c.workType} onChange={(e) => set('workType', e.target.value as CostEntry['workType'])}>
            {WORK_TYPES.map((w) => <option key={w}>{w}</option>)}
          </select>
        </Field>
        <Field label="原価区分">
          <select value={c.costType} onChange={(e) => set('costType', e.target.value as CostEntry['costType'])}>
            {COST_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="摘要" wide><input value={c.description} onChange={(e) => set('description', e.target.value)} placeholder="例：生コン 21-18-20" /></Field>
        <Field label="数量"><input type="number" step="any" value={c.quantity} onChange={(e) => set('quantity', Number(e.target.value))} /></Field>
        <Field label="単位"><input value={c.unit} onChange={(e) => set('unit', e.target.value)} /></Field>
        <Field label="単価（円）"><input type="number" step="any" value={c.unitPrice} onChange={(e) => set('unitPrice', Number(e.target.value))} /></Field>
        <Field label="金額（税抜・円）"><input type="number" value={c.amount} onChange={(e) => setC({ ...c, amount: Number(e.target.value) })} /></Field>
        <div className="form-actions wide">
          <span className="muted">金額: {yen(c.amount)}</span>
          <button type="button" className="btn" onClick={onClose}>キャンセル</button>
          <button type="submit" className="btn primary">保存</button>
        </div>
      </form>
    </Modal>
  )
}
