import { describe, expect, it } from 'vitest'
import { compareBy, forecastCost, summarize, summarizeAll } from './calc'
import { createSampleData } from './sample'
import { ledgerReducer } from './store'
import type { BudgetLine, CostEntry, Project } from './types'

const project: Project = {
  id: 'p', code: 'T-1', name: 'テスト工事', customerId: 'c', site: '', manager: '', startDate: '2026-01-01', endDate: '2026-03-31', status: '施工中', contractAmount: 1_000_000,
}
const b = (workType: BudgetLine['workType'], costType: BudgetLine['costType'], amount: number): BudgetLine => ({ id: `${workType}${costType}`, projectId: 'p', workType, costType, amount })
const c = (workType: CostEntry['workType'], costType: CostEntry['costType'], amount: number): CostEntry => ({
  id: Math.random().toString(), projectId: 'p', date: '2026-02-01', workType, costType, vendorId: '', description: '', quantity: 1, unit: '式', unitPrice: amount, amount,
})

describe('着地見込原価', () => {
  it('工種×区分ごとに予算と実績の大きい方を合計する', () => {
    const budgets = [b('基礎工事', '材料費', 300_000), b('内装工事', '外注費', 400_000)]
    const costs = [c('基礎工事', '材料費', 350_000), c('内装工事', '外注費', 100_000), c('諸経費', '経費', 20_000)]
    expect(forecastCost(budgets, costs)).toBe(350_000 + 400_000 + 20_000)
  })
})

describe('summarize', () => {
  it('粗利・消化率・未入金を計算する', () => {
    const s = summarize(project, [b('基礎工事', '材料費', 800_000)], [c('基礎工事', '材料費', 400_000)], [
      { id: 'r', projectId: 'p', date: '2026-02-01', amount: 300_000, note: '' },
    ])
    expect(s.plannedProfit).toBe(200_000)
    expect(s.currentProfit).toBe(600_000)
    expect(s.forecastProfit).toBe(200_000)
    expect(s.forecastMargin).toBeCloseTo(0.2)
    expect(s.consumption).toBeCloseTo(0.5)
    expect(s.unreceived).toBe(700_000)
    expect(s.alerts).toEqual([])
  })
  it('赤字見込みと予算超過を警告する', () => {
    const s = summarize(project, [b('基礎工事', '材料費', 900_000)], [c('基礎工事', '材料費', 1_100_000)], [])
    expect(s.forecastProfit).toBe(-100_000)
    expect(s.alerts).toContain('赤字見込み')
    expect(s.alerts).toContain('材料費が予算超過')
  })
})

describe('compareBy', () => {
  it('予算も実績もない行は出さない', () => {
    const rows = compareBy(['材料費', '労務費'] as const, [b('基礎工事', '材料費', 100)], [c('基礎工事', '材料費', 50)], (x) => x.costType)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ label: '材料費', budget: 100, actual: 50, diff: 50 })
  })
})

describe('サンプルデータ', () => {
  it('実行予算どおりの工事と赤字見込みの工事を含む', () => {
    const all = summarizeAll(createSampleData())
    expect(all.find((s) => s.project.id === 'p2')!.alerts.length).toBeGreaterThan(0)
    expect(all.find((s) => s.project.id === 'p1')!.forecastProfit).toBeGreaterThan(0)
  })
})

describe('reducer', () => {
  it('工事を削除すると関連データも消える', () => {
    const d = createSampleData()
    const next = ledgerReducer(d, { type: 'remove', collection: 'projects', id: 'p1' })
    expect(next.projects.some((p) => p.id === 'p1')).toBe(false)
    expect(next.costs.some((x) => x.projectId === 'p1')).toBe(false)
    expect(next.budgets.some((x) => x.projectId === 'p1')).toBe(false)
  })
})
