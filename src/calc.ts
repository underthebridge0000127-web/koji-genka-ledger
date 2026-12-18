import type { BudgetLine, CostEntry, CostType, LedgerData, Project, Receipt, WorkType } from './types'
import { COST_TYPES } from './types'

export interface ProjectSummary {
  project: Project
  contract: number
  budget: number
  actual: number
  received: number
  /** 予定粗利 = 請負金額 − 実行予算 */
  plannedProfit: number
  /** 現時点粗利 = 請負金額 − 原価累計 */
  currentProfit: number
  /** 着地見込原価 = 工種×原価区分ごとに max(予算, 実績) を合計 */
  forecastCost: number
  forecastProfit: number
  forecastMargin: number | null
  /** 予算消化率 = 原価累計 ÷ 実行予算 */
  consumption: number | null
  unreceived: number
  alerts: string[]
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const ratio = (a: number, b: number) => (b === 0 ? null : a / b)

const key = (w: WorkType, c: CostType) => `${w}|${c}`

export function forecastCost(budgets: BudgetLine[], costs: CostEntry[]): number {
  const m = new Map<string, { b: number; a: number }>()
  for (const b of budgets) {
    const k = key(b.workType, b.costType)
    const v = m.get(k) ?? { b: 0, a: 0 }
    v.b += b.amount
    m.set(k, v)
  }
  for (const c of costs) {
    const k = key(c.workType, c.costType)
    const v = m.get(k) ?? { b: 0, a: 0 }
    v.a += c.amount
    m.set(k, v)
  }
  let total = 0
  for (const v of m.values()) total += Math.max(v.b, v.a)
  return total
}

export function summarize(
  project: Project,
  budgets: BudgetLine[],
  costs: CostEntry[],
  receipts: Receipt[],
): ProjectSummary {
  const pb = budgets.filter((b) => b.projectId === project.id)
  const pc = costs.filter((c) => c.projectId === project.id)
  const pr = receipts.filter((r) => r.projectId === project.id)
  const contract = project.contractAmount
  const budget = sum(pb.map((b) => b.amount))
  const actual = sum(pc.map((c) => c.amount))
  const received = sum(pr.map((r) => r.amount))
  const fc = forecastCost(pb, pc)
  const forecastProfit = contract - fc
  const consumption = ratio(actual, budget)
  const alerts: string[] = []
  if (forecastProfit < 0) alerts.push('赤字見込み')
  else if (contract > 0 && forecastProfit / contract < 0.1) alerts.push('粗利率10%未満の見込み')
  if (consumption !== null && consumption > 0.9 && project.status !== '精算済' && project.status !== '完成')
    alerts.push(`予算消化率 ${(consumption * 100).toFixed(0)}%`)
  for (const t of COST_TYPES) {
    const b = sum(pb.filter((x) => x.costType === t).map((x) => x.amount))
    const a = sum(pc.filter((x) => x.costType === t).map((x) => x.amount))
    if (a > b && b > 0) alerts.push(`${t}が予算超過`)
  }
  if (budget === 0 && project.status !== '見積中') alerts.push('実行予算が未登録')
  return {
    project,
    contract,
    budget,
    actual,
    received,
    plannedProfit: contract - budget,
    currentProfit: contract - actual,
    forecastCost: fc,
    forecastProfit,
    forecastMargin: budget === 0 && actual === 0 ? null : ratio(forecastProfit, contract),
    consumption,
    unreceived: contract - received,
    alerts,
  }
}

export function summarizeAll(data: LedgerData): ProjectSummary[] {
  return data.projects.map((p) => summarize(p, data.budgets, data.costs, data.receipts))
}

export interface CompareRow {
  label: string
  budget: number
  actual: number
  diff: number
  consumption: number | null
}

export function compareBy<K extends string>(
  keys: readonly K[],
  budgets: BudgetLine[],
  costs: CostEntry[],
  pick: (x: BudgetLine | CostEntry) => K,
): CompareRow[] {
  return keys
    .map((k) => {
      const budget = sum(budgets.filter((b) => pick(b) === k).map((b) => b.amount))
      const actual = sum(costs.filter((c) => pick(c) === k).map((c) => c.amount))
      return { label: k, budget, actual, diff: budget - actual, consumption: ratio(actual, budget) }
    })
    .filter((r) => r.budget !== 0 || r.actual !== 0)
}

/** 直近 n か月の月別原価（YYYY-MM 昇順） */
export function monthlyCosts(costs: CostEntry[], months: number, base = new Date()): { month: string; amount: number }[] {
  const out: { month: string; amount: number }[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1)
    const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    out.push({ month: m, amount: sum(costs.filter((c) => c.date.startsWith(m)).map((c) => c.amount)) })
  }
  return out
}
