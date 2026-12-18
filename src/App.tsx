import { Dashboard } from './pages/Dashboard'
import { ProjectList } from './pages/ProjectList'
import { ProjectDetail } from './pages/ProjectDetail'
import { CostsPage } from './pages/CostsPage'
import { Masters } from './pages/Masters'
import { DataPage } from './pages/DataPage'
import { useHashRoute } from './router'

const NAV = [
  ['dashboard', 'ダッシュボード'],
  ['projects', '工事一覧・台帳'],
  ['costs', '原価入力'],
  ['masters', 'マスタ'],
  ['data', 'データ管理'],
] as const

export default function App() {
  const [section, id] = useHashRoute()
  return (
    <div className="app">
      <aside className="side">
        <div className="brand">
          <div className="brand-mark">収</div>
          <div>
            <div className="brand-name">工事収支ノート</div>
            <div className="brand-sub">模擬システム</div>
          </div>
        </div>
        <nav>
          {NAV.map(([k, label]) => (
            <a key={k} href={`#/${k}`} className={section === k ? 'active' : ''}>{label}</a>
          ))}
        </nav>
        <div className="side-foot">金額はすべて税抜・円</div>
      </aside>
      <main>
        {section === 'projects' && id ? <ProjectDetail id={id} key={id} />
          : section === 'projects' ? <ProjectList />
          : section === 'costs' ? <CostsPage />
          : section === 'masters' ? <Masters />
          : section === 'data' ? <DataPage />
          : <Dashboard />}
      </main>
    </div>
  )
}
