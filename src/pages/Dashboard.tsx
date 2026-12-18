import { monthlyCosts, sum, summarizeAll } from '../calc'
import { go } from '../router'
import { useStore } from '../store'
import { BarChart, Kpi, Meter, Money, Pct, StatusBadge } from '../components/ui'
import { pct, today, yen } from '../format'

export function Dashboard() {
  const { data } = useStore()
  const all = summarizeAll(data)
  const active = all.filter((s) => s.project.status !== '見積中')
  const contract = sum(active.map((s) => s.contract))
  const actual = sum(active.map((s) => s.actual))
  const forecastProfit = sum(active.map((s) => s.forecastProfit))
  const unreceived = sum(active.map((s) => s.unreceived))
  const alerts = all.filter((s) => s.alerts.length > 0)
  const latest = data.costs.reduce((m, c) => (c.date > m ? c.date : m), '')
  const base = new Date(`${latest || today()}T00:00:00`)
  const monthly = monthlyCosts(data.costs, 8, base).map((m) => ({ label: `${Number(m.month.slice(5))}月`, value: m.amount }))

  return (
    <div className="page">
      <h2>ダッシュボード</h2>
      <div className="kpis">
        <Kpi label="受注工事 請負金額合計" value={yen(contract)} sub={`${active.length} 件（見積中を除く）`} />
        <Kpi label="原価累計" value={yen(actual)} sub={`請負に対し ${pct(contract ? actual / contract : null)}`} />
        <Kpi label="着地見込 粗利" value={yen(forecastProfit)} sub={`粗利率 ${pct(contract ? forecastProfit / contract : null)}`} tone={forecastProfit < 0 ? 'neg' : 'pos'} />
        <Kpi label="未入金残高" value={yen(unreceived)} />
      </div>

      <div className="grid-2">
        <section className="card">
          <h3>月別 原価発生額</h3>
          <BarChart data={monthly} />
        </section>
        <section className="card">
          <h3>注意が必要な工事 <span className="count">{alerts.length}</span></h3>
          {alerts.length === 0 ? (
            <p className="muted">問題のある工事はありません。</p>
          ) : (
            <ul className="alerts">
              {alerts.map((s) => (
                <li key={s.project.id} onClick={() => go(`projects/${s.project.id}`)}>
                  <div className="alert-title">{s.project.code} {s.project.name}</div>
                  <div className="alert-tags">{s.alerts.map((a) => <span key={a} className="tag-warn">{a}</span>)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <h3>工事別 収支一覧</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>工事番号</th><th>工事名</th><th>状態</th><th className="r">請負金額</th><th className="r">実行予算</th>
                <th className="r">原価累計</th><th>予算消化</th><th className="r">着地見込粗利</th><th className="r">粗利率</th>
              </tr>
            </thead>
            <tbody>
              {all.map((s) => (
                <tr key={s.project.id} className="clickable" onClick={() => go(`projects/${s.project.id}`)}>
                  <td>{s.project.code}</td>
                  <td>{s.project.name}</td>
                  <td><StatusBadge status={s.project.status} /></td>
                  <td className="r"><Money v={s.contract} /></td>
                  <td className="r"><Money v={s.budget} /></td>
                  <td className="r"><Money v={s.actual} /></td>
                  <td><Meter v={s.consumption} /></td>
                  <td className="r"><Money v={s.forecastProfit} signed /></td>
                  <td className="r"><Pct v={s.forecastMargin} warnBelow={0.1} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
