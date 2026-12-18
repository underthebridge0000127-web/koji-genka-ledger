import { useState } from 'react'
import { compareBy, summarize, sum } from '../calc'
import { Field, Kpi, Modal, Money, Pct, StatusBadge } from '../components/ui'
import { downloadText, toCsv } from '../csv'
import { newId, num, pct, today, yen } from '../format'
import { go } from '../router'
import { useStore } from '../store'
import { useDialog } from '../dialog'
import { COST_TYPES, WORK_TYPES, type BudgetLine, type CostEntry, type Receipt } from '../types'
import { CostForm } from './CostForm'
import { ProjectForm } from './ProjectForm'

const TABS = ['収支概要', '実行予算', '原価明細', '予算実績対比', '入金'] as const
type Tab = (typeof TABS)[number]

export function ProjectDetail({ id }: { id: string }) {
  const { data, remove } = useStore()
  const dialog = useDialog()
  const [tab, setTab] = useState<Tab>('収支概要')
  const [editing, setEditing] = useState(false)
  const project = data.projects.find((p) => p.id === id)
  if (!project) return <div className="page"><p>工事が見つかりません。</p><a href="#/projects">工事一覧へ戻る</a></div>
  const s = summarize(project, data.budgets, data.costs, data.receipts)
  const customer = data.customers.find((c) => c.id === project.customerId)

  const del = async () => {
    if (await dialog.confirm(`「${project.name}」と関連する予算・原価・入金をすべて削除します。よろしいですか？`)) {
      remove('projects', project.id)
      go('projects')
    }
  }

  return (
    <div className="page">
      <div className="breadcrumb"><a href="#/projects">工事一覧</a> / {project.code}</div>
      <div className="page-head">
        <div>
          <h2>{project.name} <StatusBadge status={project.status} /></h2>
          <div className="meta">
            {project.code}・{customer?.name ?? '得意先未設定'}・担当 {project.manager || '—'}・{project.site}・工期 {project.startDate} 〜 {project.endDate}
          </div>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => setEditing(true)}>工事情報を編集</button>
          <button className="btn danger" onClick={del}>削除</button>
        </div>
      </div>
      {s.alerts.length > 0 && <div className="alert-bar">{s.alerts.map((a) => <span key={a} className="tag-warn">{a}</span>)}</div>}

      <div className="tabs">
        {TABS.map((t) => <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}
      </div>

      {tab === '収支概要' && <Overview s={s} />}
      {tab === '実行予算' && <Budget projectId={id} />}
      {tab === '原価明細' && <Costs projectId={id} />}
      {tab === '予算実績対比' && <Compare projectId={id} />}
      {tab === '入金' && <Receipts projectId={id} contract={s.contract} />}
      {editing && <ProjectForm initial={project} onClose={() => setEditing(false)} />}
    </div>
  )
}

function Overview({ s }: { s: ReturnType<typeof summarize> }) {
  return (
    <>
      <div className="kpis">
        <Kpi label="請負金額（税抜）" value={yen(s.contract)} />
        <Kpi label="実行予算" value={yen(s.budget)} sub={`予定粗利 ${yen(s.plannedProfit)}（${pct(s.contract ? s.plannedProfit / s.contract : null)}）`} />
        <Kpi label="原価累計" value={yen(s.actual)} sub={<>予算消化率 <Pct v={s.consumption} warnAbove={0.9} /></>} />
        <Kpi label="着地見込 粗利" value={yen(s.forecastProfit)} sub={`粗利率 ${pct(s.forecastMargin)}`} tone={s.forecastProfit < 0 ? 'neg' : 'pos'} />
      </div>
      <section className="card">
        <h3>収支の内訳</h3>
        <table className="kv">
          <tbody>
            <tr><th>請負金額</th><td className="r"><Money v={s.contract} /></td><td className="muted">契約上の工事金額（税抜）</td></tr>
            <tr><th>実行予算</th><td className="r"><Money v={s.budget} /></td><td className="muted">工種・原価区分ごとに立てた予算の合計</td></tr>
            <tr><th>原価累計</th><td className="r"><Money v={s.actual} /></td><td className="muted">これまでに計上した原価</td></tr>
            <tr><th>着地見込原価</th><td className="r"><Money v={s.forecastCost} /></td><td className="muted">工種・区分ごとに「予算」と「実績」の大きい方を合計</td></tr>
            <tr><th>現時点粗利</th><td className="r"><Money v={s.currentProfit} signed /></td><td className="muted">請負金額 − 原価累計</td></tr>
            <tr><th>着地見込粗利</th><td className="r"><Money v={s.forecastProfit} signed /></td><td className="muted">請負金額 − 着地見込原価</td></tr>
            <tr><th>入金累計</th><td className="r"><Money v={s.received} /></td><td className="muted">未入金残 {yen(s.unreceived)}</td></tr>
          </tbody>
        </table>
      </section>
    </>
  )
}

function Budget({ projectId }: { projectId: string }) {
  const { data, upsert, remove } = useStore()
  const lines = data.budgets.filter((b) => b.projectId === projectId)
  const [edit, setEdit] = useState<BudgetLine | null>(null)
  const blank = (): BudgetLine => ({ id: newId(), projectId, workType: WORK_TYPES[0], costType: '材料費', amount: 0 })
  const sorted = [...lines].sort((a, b) => WORK_TYPES.indexOf(a.workType) - WORK_TYPES.indexOf(b.workType) || COST_TYPES.indexOf(a.costType) - COST_TYPES.indexOf(b.costType))
  return (
    <section className="card">
      <div className="card-head">
        <h3>実行予算（合計 {yen(sum(lines.map((l) => l.amount)))}）</h3>
        <button className="btn primary" onClick={() => setEdit(blank())}>＋ 予算行を追加</button>
      </div>
      <table>
        <thead><tr><th>工種</th><th>原価区分</th><th className="r">予算額</th><th>備考</th><th /></tr></thead>
        <tbody>
          {sorted.map((l) => (
            <tr key={l.id}>
              <td>{l.workType}</td><td>{l.costType}</td><td className="r"><Money v={l.amount} /></td><td className="muted">{l.note}</td>
              <td className="r nowrap">
                <button className="link" onClick={() => setEdit(l)}>編集</button>
                <button className="link danger" onClick={() => remove('budgets', l.id)}>削除</button>
              </td>
            </tr>
          ))}
          {sorted.length === 0 && <tr><td colSpan={5} className="muted center">予算が未登録です。「予算行を追加」から登録してください。</td></tr>}
        </tbody>
      </table>
      {edit && (
        <Modal title="実行予算" onClose={() => setEdit(null)}>
          <form className="form-grid" onSubmit={(e) => { e.preventDefault(); upsert('budgets', edit); setEdit(null) }}>
            <Field label="工種">
              <select value={edit.workType} onChange={(e) => setEdit({ ...edit, workType: e.target.value as BudgetLine['workType'] })}>
                {WORK_TYPES.map((w) => <option key={w}>{w}</option>)}
              </select>
            </Field>
            <Field label="原価区分">
              <select value={edit.costType} onChange={(e) => setEdit({ ...edit, costType: e.target.value as BudgetLine['costType'] })}>
                {COST_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="予算額（税抜・円）"><input type="number" min={0} step={1000} value={edit.amount} onChange={(e) => setEdit({ ...edit, amount: Number(e.target.value) })} /></Field>
            <Field label="備考"><input value={edit.note ?? ''} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
            <div className="form-actions wide">
              <button type="button" className="btn" onClick={() => setEdit(null)}>キャンセル</button>
              <button type="submit" className="btn primary">保存</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  )
}

export function CostTable({ costs, showProject }: { costs: CostEntry[]; showProject?: boolean }) {
  const { data, remove } = useStore()
  const dialog = useDialog()
  const [edit, setEdit] = useState<CostEntry | null>(null)
  const vendor = (id: string) => data.vendors.find((v) => v.id === id)?.name ?? '—'
  const proj = (id: string) => data.projects.find((p) => p.id === id)
  const sorted = [...costs].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>日付</th>{showProject && <th>工事</th>}<th>工種</th><th>区分</th><th>取引先</th><th>摘要</th>
              <th className="r">数量</th><th>単位</th><th className="r">単価</th><th className="r">金額</th><th />
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => (
              <tr key={c.id}>
                <td className="nowrap">{c.date}</td>
                {showProject && <td><a href={`#/projects/${c.projectId}`}>{proj(c.projectId)?.code}</a> {proj(c.projectId)?.name}</td>}
                <td>{c.workType}</td><td>{c.costType}</td><td>{vendor(c.vendorId)}</td><td>{c.description}</td>
                <td className="r">{num(c.quantity)}</td><td>{c.unit}</td><td className="r">{num(c.unitPrice)}</td>
                <td className="r"><Money v={c.amount} /></td>
                <td className="r nowrap">
                  <button className="link" onClick={() => setEdit(c)}>編集</button>
                  <button className="link danger" onClick={async () => (await dialog.confirm('この原価を削除しますか？')) && remove('costs', c.id)}>削除</button>
                </td>
              </tr>
            ))}
            {sorted.length === 0 && <tr><td colSpan={showProject ? 11 : 10} className="muted center">原価がありません</td></tr>}
          </tbody>
          <tfoot>
            <tr><th colSpan={showProject ? 9 : 8}>合計（{sorted.length} 件）</th><th className="r"><Money v={sum(sorted.map((c) => c.amount))} /></th><th /></tr>
          </tfoot>
        </table>
      </div>
      {edit && <CostForm initial={edit} onClose={() => setEdit(null)} />}
    </>
  )
}

function Costs({ projectId }: { projectId: string }) {
  const { data } = useStore()
  const [adding, setAdding] = useState(false)
  const costs = data.costs.filter((c) => c.projectId === projectId)
  const project = data.projects.find((p) => p.id === projectId)!
  const exportCsv = () => {
    const vendor = (id: string) => data.vendors.find((v) => v.id === id)?.name ?? ''
    downloadText(`原価明細_${project.code}.csv`, toCsv([
      ['日付', '工種', '原価区分', '取引先', '摘要', '数量', '単位', '単価', '金額'],
      ...costs.map((c) => [c.date, c.workType, c.costType, vendor(c.vendorId), c.description, c.quantity, c.unit, c.unitPrice, c.amount]),
    ]))
  }
  return (
    <section className="card">
      <div className="card-head">
        <h3>原価明細（工事台帳）</h3>
        <div className="actions">
          <button className="btn" onClick={exportCsv}>CSV出力</button>
          <button className="btn primary" onClick={() => setAdding(true)}>＋ 原価を入力</button>
        </div>
      </div>
      <CostTable costs={costs} />
      {adding && <CostForm projectId={projectId} onClose={() => setAdding(false)} />}
    </section>
  )
}

function CompareTable({ title, rows }: { title: string; rows: ReturnType<typeof compareBy> }) {
  const tb = sum(rows.map((r) => r.budget))
  const ta = sum(rows.map((r) => r.actual))
  return (
    <section className="card">
      <h3>{title}</h3>
      <div className="table-wrap">
      <table>
        <thead><tr><th /><th className="r">実行予算</th><th className="r">実績原価</th><th className="r">残予算（差額）</th><th className="r">消化率</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className={r.diff < 0 ? 'row-over' : ''}>
              <td>{r.label}</td>
              <td className="r"><Money v={r.budget} /></td>
              <td className="r"><Money v={r.actual} /></td>
              <td className="r"><Money v={r.diff} signed /></td>
              <td className="r"><Pct v={r.consumption} warnAbove={1} /></td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><th>合計</th><th className="r"><Money v={tb} /></th><th className="r"><Money v={ta} /></th><th className="r"><Money v={tb - ta} signed /></th><th className="r">{pct(tb ? ta / tb : null)}</th></tr>
        </tfoot>
      </table>
      </div>
    </section>
  )
}

function Compare({ projectId }: { projectId: string }) {
  const { data } = useStore()
  const b = data.budgets.filter((x) => x.projectId === projectId)
  const c = data.costs.filter((x) => x.projectId === projectId)
  return (
    <div className="grid-2">
      <CompareTable title="原価区分別" rows={compareBy(COST_TYPES, b, c, (x) => x.costType)} />
      <CompareTable title="工種別" rows={compareBy(WORK_TYPES, b, c, (x) => x.workType)} />
    </div>
  )
}

function Receipts({ projectId, contract }: { projectId: string; contract: number }) {
  const { data, upsert, remove } = useStore()
  const list = data.receipts.filter((r) => r.projectId === projectId).sort((a, b) => a.date.localeCompare(b.date))
  const [edit, setEdit] = useState<Receipt | null>(null)
  const total = sum(list.map((r) => r.amount))
  return (
    <section className="card">
      <div className="card-head">
        <h3>入金管理（入金累計 {yen(total)} ／ 未入金残 {yen(contract - total)}）</h3>
        <button className="btn primary" onClick={() => setEdit({ id: newId(), projectId, date: today(), amount: 0, note: '' })}>＋ 入金を登録</button>
      </div>
      <table>
        <thead><tr><th>入金日</th><th>摘要</th><th className="r">入金額</th><th className="r">累計</th><th className="r">入金率</th><th /></tr></thead>
        <tbody>
          {list.map((r, i) => {
            const cum = sum(list.slice(0, i + 1).map((x) => x.amount))
            return (
              <tr key={r.id}>
                <td>{r.date}</td><td>{r.note}</td><td className="r"><Money v={r.amount} /></td><td className="r"><Money v={cum} /></td>
                <td className="r">{pct(contract ? cum / contract : null)}</td>
                <td className="r nowrap">
                  <button className="link" onClick={() => setEdit(r)}>編集</button>
                  <button className="link danger" onClick={() => remove('receipts', r.id)}>削除</button>
                </td>
              </tr>
            )
          })}
          {list.length === 0 && <tr><td colSpan={6} className="muted center">入金はまだありません</td></tr>}
        </tbody>
      </table>
      {edit && (
        <Modal title="入金" onClose={() => setEdit(null)}>
          <form className="form-grid" onSubmit={(e) => { e.preventDefault(); upsert('receipts', edit); setEdit(null) }}>
            <Field label="入金日"><input type="date" required value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
            <Field label="入金額（円）"><input type="number" min={0} value={edit.amount} onChange={(e) => setEdit({ ...edit, amount: Number(e.target.value) })} /></Field>
            <Field label="摘要" wide><input value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} placeholder="例：中間金" /></Field>
            <div className="form-actions wide">
              <button type="button" className="btn" onClick={() => setEdit(null)}>キャンセル</button>
              <button type="submit" className="btn primary">保存</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  )
}
