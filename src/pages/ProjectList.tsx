import { useState } from 'react'
import { summarizeAll } from '../calc'
import { Meter, Money, Pct, StatusBadge } from '../components/ui'
import { downloadText, toCsv } from '../csv'
import { go } from '../router'
import { useStore } from '../store'
import { PROJECT_STATUSES, type ProjectStatus } from '../types'
import { ProjectForm } from './ProjectForm'

export function ProjectList() {
  const { data } = useStore()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<ProjectStatus | ''>('')
  const [creating, setCreating] = useState(false)
  const cust = (id: string) => data.customers.find((c) => c.id === id)?.name ?? '—'
  const rows = summarizeAll(data)
    .filter((s) => !status || s.project.status === status)
    .filter((s) => !q || `${s.project.code}${s.project.name}${cust(s.project.customerId)}${s.project.manager}`.includes(q))
    .sort((a, b) => b.project.code.localeCompare(a.project.code))

  const exportCsv = () =>
    downloadText(
      '工事一覧.csv',
      toCsv([
        ['工事番号', '工事名', '得意先', '担当', '状態', '着工日', '完成予定日', '請負金額', '実行予算', '原価累計', '着地見込原価', '着地見込粗利', '入金累計'],
        ...rows.map((s) => [
          s.project.code, s.project.name, cust(s.project.customerId), s.project.manager, s.project.status, s.project.startDate,
          s.project.endDate, s.contract, s.budget, s.actual, s.forecastCost, s.forecastProfit, s.received,
        ]),
      ]),
    )

  return (
    <div className="page">
      <div className="page-head">
        <h2>工事一覧</h2>
        <div className="actions">
          <button className="btn" onClick={exportCsv}>CSV出力</button>
          <button className="btn primary" onClick={() => setCreating(true)}>＋ 工事を登録</button>
        </div>
      </div>
      <div className="filters">
        <input placeholder="工事番号・工事名・得意先・担当で検索" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus | '')}>
          <option value="">すべての状態</option>
          {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <section className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>工事番号</th><th>工事名</th><th>得意先</th><th>担当</th><th>状態</th><th>工期</th>
                <th className="r">請負金額</th><th className="r">原価累計</th><th>予算消化</th><th className="r">着地見込粗利</th><th className="r">粗利率</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.project.id} className="clickable" onClick={() => go(`projects/${s.project.id}`)}>
                  <td>{s.project.code}</td>
                  <td>{s.project.name}{s.alerts.length > 0 && <span className="dot-warn" title={s.alerts.join(' / ')}>!</span>}</td>
                  <td>{cust(s.project.customerId)}</td>
                  <td>{s.project.manager}</td>
                  <td><StatusBadge status={s.project.status} /></td>
                  <td className="nowrap">{s.project.startDate} 〜 {s.project.endDate}</td>
                  <td className="r"><Money v={s.contract} /></td>
                  <td className="r"><Money v={s.actual} /></td>
                  <td><Meter v={s.consumption} /></td>
                  <td className="r"><Money v={s.forecastProfit} signed /></td>
                  <td className="r"><Pct v={s.forecastMargin} warnBelow={0.1} /></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={11} className="muted center">該当する工事がありません</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {creating && <ProjectForm onClose={() => setCreating(false)} onSaved={(p) => go(`projects/${p.id}`)} />}
    </div>
  )
}
