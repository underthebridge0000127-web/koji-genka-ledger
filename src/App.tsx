import { Dashboard } from './pages/Dashboard'
import { ProjectList } from './pages/ProjectList'
import { ProjectDetail } from './pages/ProjectDetail'
import { CostsPage } from './pages/CostsPage'
import { Masters } from './pages/Masters'
import { DataPage } from './pages/DataPage'
import { useHashRoute } from './router'
import { useStore, type SyncState } from './store'

const NAV = [
  ['dashboard', 'ダッシュボード'],
  ['projects', '工事一覧・台帳'],
  ['costs', '原価入力'],
  ['masters', 'マスタ'],
  ['data', 'データ管理'],
] as const

export default function App() {
  const [section, id] = useHashRoute()
  const { sync } = useStore()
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
        <div className="side-foot">
          <SyncBadge sync={sync} />
          <div>金額はすべて税抜・円</div>
        </div>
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

function SyncBadge({ sync }: { sync: SyncState }) {
  if (sync.mode === 'local') return <div className="sync local" title="このブラウザの中にだけ保存されます">● ブラウザ内に保存</div>
  if (sync.mode !== 'cloud') return null
  const t = sync.updatedAt ? new Date(sync.updatedAt).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
  return (
    <div className={`sync ${sync.status}`} title={sync.message ?? 'Cloudflare に保存され、同じURLを開く人と共有されます'}>
      {sync.status === 'saving' ? '● 保存中…' : sync.status === 'error' ? '● 保存エラー' : `● クラウド保存済み ${t}`}
      {sync.message && <div className="sync-msg">{sync.message}</div>}
    </div>
  )
}
