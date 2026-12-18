export type ProjectStatus = '見積中' | '受注' | '施工中' | '完成' | '精算済'
export const PROJECT_STATUSES: ProjectStatus[] = ['見積中', '受注', '施工中', '完成', '精算済']

export type CostType = '材料費' | '労務費' | '外注費' | '経費'
export const COST_TYPES: CostType[] = ['材料費', '労務費', '外注費', '経費']

export const WORK_TYPES = [
  '共通仮設',
  '仮設工事',
  '土工事',
  '基礎工事',
  '躯体工事',
  '屋根・防水工事',
  '内装工事',
  '設備工事',
  '外構工事',
  '諸経費',
] as const
export type WorkType = (typeof WORK_TYPES)[number]

export interface Customer {
  id: string
  name: string
  contact?: string
}

export interface Vendor {
  id: string
  name: string
  category: CostType
}

export interface Project {
  id: string
  code: string
  name: string
  customerId: string
  site: string
  manager: string
  startDate: string
  endDate: string
  status: ProjectStatus
  /** 請負金額（税抜） */
  contractAmount: number
  note?: string
}

export interface BudgetLine {
  id: string
  projectId: string
  workType: WorkType
  costType: CostType
  amount: number
  note?: string
}

export interface CostEntry {
  id: string
  projectId: string
  date: string
  workType: WorkType
  costType: CostType
  vendorId: string
  description: string
  quantity: number
  unit: string
  unitPrice: number
  amount: number
}

export interface Receipt {
  id: string
  projectId: string
  date: string
  amount: number
  note: string
}

export interface LedgerData {
  version: 1
  customers: Customer[]
  vendors: Vendor[]
  projects: Project[]
  budgets: BudgetLine[]
  costs: CostEntry[]
  receipts: Receipt[]
}
