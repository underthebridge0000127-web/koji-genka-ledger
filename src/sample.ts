import type { BudgetLine, CostEntry, CostType, LedgerData, Project, Receipt, WorkType } from './types'

// 模擬用のサンプルデータ。会社名・人名はすべて架空です。
export function createSampleData(): LedgerData {
  const customers = [
    { id: 'c1', name: '株式会社みどり不動産', contact: '営業部 佐藤' },
    { id: 'c2', name: '青葉市 建設課', contact: '工事係 田中' },
    { id: 'c3', name: '有限会社ひかり商事', contact: '総務 鈴木' },
    { id: 'c4', name: '個人施主 山本様', contact: '' },
  ]
  const vendors: { id: string; name: string; category: CostType }[] = [
    { id: 'v1', name: '東和建材株式会社', category: '材料費' },
    { id: 'v2', name: '丸山生コン', category: '材料費' },
    { id: 'v3', name: '自社作業員', category: '労務費' },
    { id: 'v4', name: '北斗基礎工業', category: '外注費' },
    { id: 'v5', name: '中央設備工業', category: '外注費' },
    { id: 'v6', name: '大地造園', category: '外注費' },
    { id: 'v7', name: 'リース・ワン', category: '経費' },
    { id: 'v8', name: '諸口（現金払い）', category: '経費' },
  ]
  const projects: Project[] = [
    { id: 'p1', code: '2026-001', name: 'みどりヶ丘 共同住宅新築工事', customerId: 'c1', site: '青葉市みどりヶ丘2丁目', manager: '高橋', startDate: '2026-06-01', endDate: '2027-02-28', status: '施工中', contractAmount: 86_000_000 },
    { id: 'p2', code: '2026-002', name: '青葉市立第三小学校 体育館改修工事', customerId: 'c2', site: '青葉市本町5丁目', manager: '伊藤', startDate: '2026-07-15', endDate: '2026-12-25', status: '施工中', contractAmount: 32_400_000 },
    { id: 'p3', code: '2026-003', name: 'ひかり商事 倉庫外構工事', customerId: 'c3', site: '青葉市港町1丁目', manager: '高橋', startDate: '2026-08-01', endDate: '2026-10-31', status: '完成', contractAmount: 8_800_000 },
    { id: 'p4', code: '2026-004', name: '山本邸 増築工事', customerId: 'c4', site: '青葉市桜台3丁目', manager: '渡辺', startDate: '2026-09-10', endDate: '2027-01-20', status: '施工中', contractAmount: 14_500_000 },
    { id: 'p5', code: '2026-005', name: 'みどり不動産 店舗内装工事', customerId: 'c1', site: '青葉市駅前1丁目', manager: '伊藤', startDate: '2027-01-15', endDate: '2027-03-31', status: '見積中', contractAmount: 11_000_000 },
  ]

  // 実行予算 [工事, 工種, 区分, 金額]
  const budgetSrc: [string, WorkType, CostType, number][] = [
    ['p1', '共通仮設', '経費', 2_800_000], ['p1', '仮設工事', '外注費', 3_600_000], ['p1', '土工事', '外注費', 4_200_000],
    ['p1', '基礎工事', '材料費', 6_500_000], ['p1', '基礎工事', '外注費', 7_800_000], ['p1', '躯体工事', '材料費', 15_000_000],
    ['p1', '躯体工事', '労務費', 9_500_000], ['p1', '屋根・防水工事', '外注費', 3_900_000], ['p1', '内装工事', '外注費', 8_200_000],
    ['p1', '設備工事', '外注費', 9_800_000], ['p1', '諸経費', '経費', 2_400_000],
    ['p2', '共通仮設', '経費', 1_200_000], ['p2', '仮設工事', '外注費', 2_600_000], ['p2', '屋根・防水工事', '外注費', 6_800_000],
    ['p2', '内装工事', '材料費', 4_900_000], ['p2', '内装工事', '労務費', 4_300_000], ['p2', '設備工事', '外注費', 5_200_000],
    ['p2', '諸経費', '経費', 1_100_000],
    ['p3', '土工事', '外注費', 1_500_000], ['p3', '外構工事', '材料費', 2_300_000], ['p3', '外構工事', '外注費', 2_600_000],
    ['p3', '外構工事', '労務費', 600_000], ['p3', '諸経費', '経費', 300_000],
    ['p4', '仮設工事', '外注費', 650_000], ['p4', '基礎工事', '外注費', 1_800_000], ['p4', '躯体工事', '材料費', 3_200_000],
    ['p4', '躯体工事', '労務費', 2_400_000], ['p4', '内装工事', '外注費', 2_100_000], ['p4', '設備工事', '外注費', 1_300_000],
    ['p4', '諸経費', '経費', 450_000],
  ]
  const budgets: BudgetLine[] = budgetSrc.map(([projectId, workType, costType, amount], i) => ({
    id: `b${i + 1}`, projectId, workType, costType, amount,
  }))

  const vendorFor: Record<CostType, string[]> = { 材料費: ['v1', 'v2'], 労務費: ['v3'], 外注費: ['v4', 'v5', 'v6'], 経費: ['v7', 'v8'] }
  const descFor: Record<CostType, string> = { 材料費: '資材購入', 労務費: '作業員 人工', 外注費: '出来高払い', 経費: '機材リース・諸経費' }

  // 進捗（予算に対する実績の割合）: p2 は内装・屋根で超過させて赤字気味にする
  const progress: Record<string, number> = { p1: 0.52, p2: 1.0, p3: 0.97, p4: 0.38 }
  const overrun: Record<string, number> = { 'p2|屋根・防水工事|外注費': 1.32, 'p2|内装工事|労務費': 1.28, 'p1|躯体工事|材料費': 0.78 }
  const range: Record<string, [string, number]> = { p1: ['2026-06', 7], p2: ['2026-07', 6], p3: ['2026-08', 3], p4: ['2026-09', 4] }

  let seed = 42
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)

  const costs: CostEntry[] = []
  for (const b of budgets) {
    const prog = progress[b.projectId]
    if (!prog) continue
    const total = Math.round((b.amount * prog * (overrun[`${b.projectId}|${b.workType}|${b.costType}`] ?? 1)) / 1000) * 1000
    const [start, months] = range[b.projectId]
    const [sy, sm] = start.split('-').map(Number)
    const parts = Math.max(1, Math.min(months, Math.round(total / 1_500_000) + 1))
    let remaining = total
    for (let i = 0; i < parts; i++) {
      const amount = i === parts - 1 ? remaining : Math.round((total / parts) * (0.8 + rand() * 0.4) / 1000) * 1000
      remaining -= amount
      const mIdx = Math.min(months - 1, Math.floor((i / parts) * months + rand()))
      const d = new Date(sy, sm - 1 + mIdx, 5 + Math.floor(rand() * 20))
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const vs = vendorFor[b.costType]
      const isLabor = b.costType === '労務費'
      const unitPrice = isLabor ? 25_000 : amount
      costs.push({
        id: `e${costs.length + 1}`,
        projectId: b.projectId,
        date,
        workType: b.workType,
        costType: b.costType,
        vendorId: vs[Math.floor(rand() * vs.length)],
        description: `${b.workType} ${descFor[b.costType]}`,
        quantity: isLabor ? Math.round(amount / unitPrice) : 1,
        unit: isLabor ? '人工' : '式',
        unitPrice,
        amount: isLabor ? Math.round(amount / unitPrice) * unitPrice : amount,
      })
    }
  }
  costs.sort((a, b) => a.date.localeCompare(b.date))

  const receipts: Receipt[] = [
    { id: 'r1', projectId: 'p1', date: '2026-06-30', amount: 25_800_000, note: '着手金（30%）' },
    { id: 'r2', projectId: 'p1', date: '2026-10-31', amount: 25_800_000, note: '中間金（30%）' },
    { id: 'r3', projectId: 'p2', date: '2026-09-30', amount: 12_960_000, note: '前払金（40%）' },
    { id: 'r4', projectId: 'p3', date: '2026-08-10', amount: 2_640_000, note: '着手金' },
    { id: 'r5', projectId: 'p3', date: '2026-11-30', amount: 6_160_000, note: '完成払い' },
    { id: 'r6', projectId: 'p4', date: '2026-09-15', amount: 4_350_000, note: '契約金' },
  ]

  return { version: 1, customers, vendors, projects, budgets, costs, receipts }
}
