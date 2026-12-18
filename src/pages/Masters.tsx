import { useState } from 'react'
import { sum } from '../calc'
import { Field, Modal, Money } from '../components/ui'
import { newId } from '../format'
import { useStore } from '../store'
import { useDialog } from '../dialog'
import { COST_TYPES, type Customer, type Vendor } from '../types'

export function Masters() {
  const { data, upsert, remove } = useStore()
  const { notify } = useDialog()
  const [cust, setCust] = useState<Customer | null>(null)
  const [vend, setVend] = useState<Vendor | null>(null)
  const tryRemoveCustomer = (c: Customer) => {
    if (data.projects.some((p) => p.customerId === c.id)) return notify('この得意先を使っている工事があるため削除できません。')
    remove('customers', c.id)
  }
  const tryRemoveVendor = (v: Vendor) => {
    if (data.costs.some((x) => x.vendorId === v.id)) return notify('この取引先の原価があるため削除できません。')
    remove('vendors', v.id)
  }
  return (
    <div className="page">
      <h2>マスタ管理</h2>
      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h3>得意先</h3>
            <button className="btn primary" onClick={() => setCust({ id: newId(), name: '', contact: '' })}>＋ 追加</button>
          </div>
          <table>
            <thead><tr><th>名称</th><th>担当窓口</th><th className="r">受注件数</th><th /></tr></thead>
            <tbody>
              {data.customers.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td><td>{c.contact}</td><td className="r">{data.projects.filter((p) => p.customerId === c.id).length}</td>
                  <td className="r nowrap"><button className="link" onClick={() => setCust(c)}>編集</button><button className="link danger" onClick={() => tryRemoveCustomer(c)}>削除</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card">
          <div className="card-head">
            <h3>取引先（仕入・外注）</h3>
            <button className="btn primary" onClick={() => setVend({ id: newId(), name: '', category: '材料費' })}>＋ 追加</button>
          </div>
          <table>
            <thead><tr><th>名称</th><th>既定の原価区分</th><th className="r">取引累計</th><th /></tr></thead>
            <tbody>
              {data.vendors.map((v) => (
                <tr key={v.id}>
                  <td>{v.name}</td><td>{v.category}</td><td className="r"><Money v={sum(data.costs.filter((c) => c.vendorId === v.id).map((c) => c.amount))} /></td>
                  <td className="r nowrap"><button className="link" onClick={() => setVend(v)}>編集</button><button className="link danger" onClick={() => tryRemoveVendor(v)}>削除</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      {cust && (
        <Modal title="得意先" onClose={() => setCust(null)}>
          <form className="form-grid" onSubmit={(e) => { e.preventDefault(); upsert('customers', cust); setCust(null) }}>
            <Field label="名称" wide><input required value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} /></Field>
            <Field label="担当窓口" wide><input value={cust.contact ?? ''} onChange={(e) => setCust({ ...cust, contact: e.target.value })} /></Field>
            <div className="form-actions wide"><button type="button" className="btn" onClick={() => setCust(null)}>キャンセル</button><button className="btn primary">保存</button></div>
          </form>
        </Modal>
      )}
      {vend && (
        <Modal title="取引先" onClose={() => setVend(null)}>
          <form className="form-grid" onSubmit={(e) => { e.preventDefault(); upsert('vendors', vend); setVend(null) }}>
            <Field label="名称" wide><input required value={vend.name} onChange={(e) => setVend({ ...vend, name: e.target.value })} /></Field>
            <Field label="既定の原価区分">
              <select value={vend.category} onChange={(e) => setVend({ ...vend, category: e.target.value as Vendor['category'] })}>
                {COST_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <div className="form-actions wide"><button type="button" className="btn" onClick={() => setVend(null)}>キャンセル</button><button className="btn primary">保存</button></div>
          </form>
        </Modal>
      )}
    </div>
  )
}
