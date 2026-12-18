import { useState } from 'react'
import { Field, Modal } from '../components/ui'
import { newId, today } from '../format'
import { useStore } from '../store'
import { PROJECT_STATUSES, type Project } from '../types'

export function ProjectForm({ initial, onClose, onSaved }: { initial?: Project; onClose: () => void; onSaved?: (p: Project) => void }) {
  const { data, upsert } = useStore()
  const nextCode = () => {
    const y = new Date().getFullYear()
    const n = data.projects.filter((p) => p.code.startsWith(`${y}-`)).length + 1
    return `${y}-${String(n).padStart(3, '0')}`
  }
  const [p, setP] = useState<Project>(
    initial ?? {
      id: newId(), code: nextCode(), name: '', customerId: data.customers[0]?.id ?? '', site: '', manager: '',
      startDate: today(), endDate: today(), status: '見積中', contractAmount: 0,
    },
  )
  const set = <K extends keyof Project>(k: K, v: Project[K]) => setP({ ...p, [k]: v })
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    upsert('projects', p)
    onSaved?.(p)
    onClose()
  }
  return (
    <Modal title={initial ? '工事情報の編集' : '工事の新規登録'} onClose={onClose}>
      <form onSubmit={save} className="form-grid">
        <Field label="工事番号"><input required value={p.code} onChange={(e) => set('code', e.target.value)} /></Field>
        <Field label="状態">
          <select value={p.status} onChange={(e) => set('status', e.target.value as Project['status'])}>
            {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="工事名" wide><input required value={p.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="得意先">
          <select required value={p.customerId} onChange={(e) => set('customerId', e.target.value)}>
            <option value="">選択してください</option>
            {data.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="現場担当者"><input value={p.manager} onChange={(e) => set('manager', e.target.value)} /></Field>
        <Field label="現場住所" wide><input value={p.site} onChange={(e) => set('site', e.target.value)} /></Field>
        <Field label="着工日"><input type="date" value={p.startDate} onChange={(e) => set('startDate', e.target.value)} /></Field>
        <Field label="完成予定日"><input type="date" value={p.endDate} onChange={(e) => set('endDate', e.target.value)} /></Field>
        <Field label="請負金額（税抜・円）">
          <input type="number" min={0} step={1000} value={p.contractAmount} onChange={(e) => set('contractAmount', Number(e.target.value))} />
        </Field>
        <Field label="備考" wide><textarea rows={2} value={p.note ?? ''} onChange={(e) => set('note', e.target.value)} /></Field>
        <div className="form-actions wide">
          <button type="button" className="btn" onClick={onClose}>キャンセル</button>
          <button type="submit" className="btn primary">保存</button>
        </div>
      </form>
    </Modal>
  )
}
