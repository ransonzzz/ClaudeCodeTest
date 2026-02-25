import db, { seedIfEmpty } from './db'
import { utils, writeFile } from 'xlsx'
import { saveAs } from 'file-saver'

// Initialize on first load
seedIfEmpty()

// ─── Accounts ───
export const getAccounts = () => db.accounts.orderBy('id').toArray()

export const createAccount = async (data) => {
  const existing = await db.accounts.where('name').equals(data.name).first()
  if (existing) throw new Error('账户名称已存在')
  const id = await db.accounts.add({
    name: data.name,
    type: data.type,
    created_date: data.created_date || new Date().toISOString().slice(0, 10),
  })
  return db.accounts.get(id)
}

export const updateAccount = async (id, data) => {
  if (data.name) {
    const dup = await db.accounts.where('name').equals(data.name).first()
    if (dup && dup.id !== id) throw new Error('账户名称已存在')
  }
  await db.accounts.update(id, data)
  // Also update denormalized fields in ledger entries
  const updates = {}
  if (data.name) updates.account_name = data.name
  if (data.type) updates.account_type = data.type
  if (Object.keys(updates).length > 0) {
    await db.ledger_entries.where('account_id').equals(id).modify(updates)
  }
  return db.accounts.get(id)
}

export const deleteAccount = async (id) => {
  await db.ledger_entries.where('account_id').equals(id).delete()
  await db.accounts.delete(id)
}

// ─── Asset Categories ───
export const getCategories = () => db.asset_categories.orderBy('id').toArray()

export const createCategory = async (data) => {
  const existing = await db.asset_categories.where('name').equals(data.name).first()
  if (existing) throw new Error('资产类别名称已存在')
  const id = await db.asset_categories.add({
    name: data.name,
    created_date: data.created_date || new Date().toISOString().slice(0, 10),
  })
  return db.asset_categories.get(id)
}

export const updateCategory = async (id, data) => {
  if (data.name) {
    const dup = await db.asset_categories.where('name').equals(data.name).first()
    if (dup && dup.id !== id) throw new Error('资产类别名称已存在')
  }
  await db.asset_categories.update(id, data)
  if (data.name) {
    await db.ledger_entries.where('asset_category_id').equals(id).modify({ asset_category_name: data.name })
  }
  return db.asset_categories.get(id)
}

export const deleteCategory = async (id) => {
  await db.asset_categories.delete(id)
}

// ─── Ledger ───
export const getLedger = async (params = {}) => {
  let collection = db.ledger_entries.orderBy('id')
  let results = await collection.toArray()
  if (params.update_date) results = results.filter(e => e.update_date === params.update_date)
  if (params.account_id) results = results.filter(e => e.account_id === params.account_id)
  if (params.currency) results = results.filter(e => e.currency === params.currency)
  results.sort((a, b) => {
    if (b.update_date !== a.update_date) return b.update_date.localeCompare(a.update_date)
    if (a.account_id !== b.account_id) return a.account_id - b.account_id
    return a.id - b.id
  })
  return results
}

export const getLedgerDates = async () => {
  const all = await db.ledger_entries.orderBy('update_date').uniqueKeys()
  return [...all].sort().reverse()
}

export const getLedgerSummary = async (update_date) => {
  const entries = await db.ledger_entries.where('update_date').equals(update_date).toArray()
  const groups = {}
  for (const e of entries) {
    const key = `${e.account_id}_${e.currency}`
    if (!groups[key]) {
      groups[key] = {
        account_id: e.account_id,
        account_name: e.account_name,
        account_type: e.account_type,
        currency: e.currency,
        total_value: 0,
      }
    }
    groups[key].total_value += e.current_value
  }
  return Object.values(groups).sort((a, b) => a.account_id - b.account_id)
}

export const createLedgerEntry = async (data) => {
  const account = await db.accounts.get(data.account_id)
  if (!account) throw new Error('账户不存在')
  let asset_category_name = null
  if (data.asset_category_id) {
    const cat = await db.asset_categories.get(data.asset_category_id)
    if (cat) asset_category_name = cat.name
  }
  const id = await db.ledger_entries.add({
    update_date: data.update_date,
    account_id: data.account_id,
    account_name: account.name,
    account_type: account.type,
    asset_category_id: data.asset_category_id || null,
    asset_category_name,
    asset_code: data.asset_code || null,
    asset_name: data.asset_name || null,
    current_value: data.current_value,
    currency: data.currency || 'CNY',
  })
  return db.ledger_entries.get(id)
}

export const batchCreateLedger = async (data) => {
  const account = await db.accounts.get(data.account_id)
  if (!account) throw new Error('账户不存在')
  // Delete old entries for this account+date
  await db.ledger_entries
    .where('update_date').equals(data.update_date)
    .filter(e => e.account_id === data.account_id)
    .delete()

  const results = []
  for (const item of data.entries) {
    let asset_category_name = null
    if (item.asset_category_id) {
      const cat = await db.asset_categories.get(item.asset_category_id)
      if (cat) asset_category_name = cat.name
    }
    const id = await db.ledger_entries.add({
      update_date: data.update_date,
      account_id: data.account_id,
      account_name: account.name,
      account_type: account.type,
      asset_category_id: item.asset_category_id || null,
      asset_category_name,
      asset_code: item.asset_code || null,
      asset_name: item.asset_name || null,
      current_value: item.current_value,
      currency: item.currency || 'CNY',
    })
    results.push(await db.ledger_entries.get(id))
  }
  return results
}

export const updateLedgerEntry = async (id, data) => {
  const entry = await db.ledger_entries.get(id)
  if (!entry) throw new Error('记录不存在')
  const updates = {}
  if (data.update_date !== undefined) updates.update_date = data.update_date
  if (data.account_id !== undefined) {
    const account = await db.accounts.get(data.account_id)
    if (!account) throw new Error('账户不存在')
    updates.account_id = data.account_id
    updates.account_name = account.name
    updates.account_type = account.type
  }
  if (data.asset_category_id !== undefined) {
    updates.asset_category_id = data.asset_category_id
    if (data.asset_category_id) {
      const cat = await db.asset_categories.get(data.asset_category_id)
      updates.asset_category_name = cat ? cat.name : null
    } else {
      updates.asset_category_name = null
    }
  }
  if (data.asset_code !== undefined) updates.asset_code = data.asset_code
  if (data.asset_name !== undefined) updates.asset_name = data.asset_name
  if (data.current_value !== undefined) updates.current_value = data.current_value
  if (data.currency !== undefined) updates.currency = data.currency
  await db.ledger_entries.update(id, updates)
  return db.ledger_entries.get(id)
}

export const deleteLedgerEntry = async (id) => {
  await db.ledger_entries.delete(id)
}

// ─── Export functions ───
const TYPE_LABEL = (t) => t === 'simple' ? '简单账户' : '多资产账户'

export const exportLedgerCSV = async (update_date) => {
  let entries = await db.ledger_entries.toArray()
  if (update_date) entries = entries.filter(e => e.update_date === update_date)
  entries.sort((a, b) => b.update_date.localeCompare(a.update_date) || a.account_id - b.account_id || a.id - b.id)

  const rows = entries.map(e => ({
    'ID': e.id,
    '数据更新日期': e.update_date,
    '账户ID': e.account_id,
    '账户名称': e.account_name,
    '账户类型': TYPE_LABEL(e.account_type),
    '资产类别ID': e.asset_category_id || '',
    '资产类别名称': e.asset_category_name || '',
    '具体资产代码': e.asset_code || '',
    '具体资产名称': e.asset_name || '',
    '现值金额': e.current_value,
    '币种': e.currency,
  }))
  const ws = utils.json_to_sheet(rows)
  const wb = utils.book_new()
  utils.book_append_sheet(wb, ws, '记账宽表')
  writeFile(wb, 'ledger.csv', { bookType: 'csv' })
}

export const exportLedgerExcel = async (update_date) => {
  // Ledger sheet
  let entries = await db.ledger_entries.toArray()
  if (update_date) entries = entries.filter(e => e.update_date === update_date)
  entries.sort((a, b) => b.update_date.localeCompare(a.update_date) || a.account_id - b.account_id || a.id - b.id)
  const ledgerRows = entries.map(e => ({
    'ID': e.id, '数据更新日期': e.update_date, '账户ID': e.account_id,
    '账户名称': e.account_name, '账户类型': TYPE_LABEL(e.account_type),
    '资产类别ID': e.asset_category_id || '', '资产类别名称': e.asset_category_name || '',
    '具体资产代码': e.asset_code || '', '具体资产名称': e.asset_name || '',
    '现值金额': e.current_value, '币种': e.currency,
  }))

  // Accounts sheet
  const accounts = await db.accounts.orderBy('id').toArray()
  const accountRows = accounts.map(a => ({
    '账户ID': a.id, '账户名称': a.name, '账户类型': TYPE_LABEL(a.type), '账户建立日期': a.created_date,
  }))

  // Categories sheet
  const cats = await db.asset_categories.orderBy('id').toArray()
  const catRows = cats.map(c => ({
    '资产类别ID': c.id, '资产类别名称': c.name, '资产类别建立日期': c.created_date,
  }))

  const wb = utils.book_new()
  utils.book_append_sheet(wb, utils.json_to_sheet(ledgerRows), '记账宽表')
  utils.book_append_sheet(wb, utils.json_to_sheet(accountRows), '账户维表')
  utils.book_append_sheet(wb, utils.json_to_sheet(catRows), '资产类别维表')
  writeFile(wb, 'family_assets.xlsx')
}

export const exportAccountsCSV = async () => {
  const accounts = await db.accounts.orderBy('id').toArray()
  const rows = accounts.map(a => ({
    '账户ID': a.id, '账户名称': a.name, '账户类型': TYPE_LABEL(a.type), '账户建立日期': a.created_date,
  }))
  const ws = utils.json_to_sheet(rows)
  const wb = utils.book_new()
  utils.book_append_sheet(wb, ws, '账户维表')
  writeFile(wb, 'accounts.csv', { bookType: 'csv' })
}

export const exportCategoriesCSV = async () => {
  const cats = await db.asset_categories.orderBy('id').toArray()
  const rows = cats.map(c => ({
    '资产类别ID': c.id, '资产类别名称': c.name, '资产类别建立日期': c.created_date,
  }))
  const ws = utils.json_to_sheet(rows)
  const wb = utils.book_new()
  utils.book_append_sheet(wb, ws, '资产类别维表')
  writeFile(wb, 'categories.csv', { bookType: 'csv' })
}

// ─── Data backup & restore ───
export const exportAllData = async () => {
  const data = {
    accounts: await db.accounts.toArray(),
    asset_categories: await db.asset_categories.toArray(),
    ledger_entries: await db.ledger_entries.toArray(),
    exported_at: new Date().toISOString(),
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  saveAs(blob, `asset_backup_${new Date().toISOString().slice(0, 10)}.json`)
}

export const importAllData = async (jsonString) => {
  const data = JSON.parse(jsonString)
  await db.transaction('rw', [db.accounts, db.asset_categories, db.ledger_entries], async () => {
    await db.accounts.clear()
    await db.asset_categories.clear()
    await db.ledger_entries.clear()
    if (data.accounts) await db.accounts.bulkAdd(data.accounts)
    if (data.asset_categories) await db.asset_categories.bulkAdd(data.asset_categories)
    if (data.ledger_entries) await db.ledger_entries.bulkAdd(data.ledger_entries)
  })
}
