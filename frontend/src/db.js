import Dexie from 'dexie'

const db = new Dexie('FamilyAssetManager')

db.version(1).stores({
  accounts: '++id, name, type, created_date',
  asset_categories: '++id, name, created_date',
  ledger_entries: '++id, update_date, account_id, account_name, account_type, asset_category_id, currency',
})

// ─── Seed data ───
const INITIAL_ACCOUNTS = [
  { name: '华泰证券', type: 'multi_asset' },
  { name: '富途证券-港股', type: 'multi_asset' },
  { name: '富途证券-美股', type: 'multi_asset' },
  { name: '长桥证券-港股', type: 'multi_asset' },
  { name: '长桥证券-美股', type: 'multi_asset' },
  { name: '支付宝-基金', type: 'multi_asset' },
  { name: '天天基金', type: 'multi_asset' },
  { name: '招商银行-活期', type: 'simple' },
  { name: '招商银行-理财', type: 'simple' },
  { name: '微信零钱通', type: 'simple' },
  { name: '支付宝-余额宝', type: 'simple' },
]

const INITIAL_CATEGORIES = [
  '沪深300', '中证500', '中证1000', '创业板指', '科创50', '上证50',
  '恒生指数', '恒生科技', '纳斯达克100', '标普500',
  '红利', '消费', '医药', '半导体', '新能源',
  '国债', '信用债', '黄金', '货币基金', '现金及等价物',
]

export async function seedIfEmpty() {
  const count = await db.accounts.count()
  if (count > 0) return

  const today = new Date().toISOString().slice(0, 10)

  await db.accounts.bulkAdd(
    INITIAL_ACCOUNTS.map(a => ({ ...a, created_date: today }))
  )
  await db.asset_categories.bulkAdd(
    INITIAL_CATEGORIES.map(name => ({ name, created_date: today }))
  )
}

export default db
