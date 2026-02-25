import React, { useEffect, useState, useCallback } from 'react'
import {
  Table, Button, Modal, Form, Input, InputNumber, Select, Space, Popconfirm,
  message, Typography, DatePicker, Tag, Divider, Card, Statistic, Row, Col, Tooltip,
} from 'antd'
import {
  PlusOutlined, DownloadOutlined, FileExcelOutlined, ReloadOutlined, EditOutlined, DeleteOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import {
  getLedger, getLedgerDates, getLedgerSummary,
  createLedgerEntry, batchCreateLedger, updateLedgerEntry, deleteLedgerEntry,
  getAccounts, getCategories,
  exportLedgerCSV, exportLedgerExcel,
} from '../api'

const CURRENCY_OPTIONS = [
  { value: 'CNY', label: 'CNY (人民币)' },
  { value: 'HKD', label: 'HKD (港币)' },
  { value: 'USD', label: 'USD (美元)' },
]

const CURRENCY_SYMBOLS = { CNY: '¥', HKD: 'HK$', USD: '$' }

function formatMoney(value, currency = 'CNY') {
  const sym = CURRENCY_SYMBOLS[currency] || ''
  return `${sym}${Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function LedgerPage() {
  const [entries, setEntries] = useState([])
  const [dates, setDates] = useState([])
  const [selectedDate, setSelectedDate] = useState(null)
  const [summary, setSummary] = useState([])
  const [accounts, setAccounts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('single') // 'single' | 'batch'
  const [editing, setEditing] = useState(null)
  const [selectedAccount, setSelectedAccount] = useState(null)
  const [batchRows, setBatchRows] = useState([{ key: 0 }])
  const [form] = Form.useForm()

  const loadMeta = useCallback(async () => {
    const [accs, cats] = await Promise.all([getAccounts(), getCategories()])
    setAccounts(accs)
    setCategories(cats)
  }, [])

  const loadDates = useCallback(async () => {
    const d = await getLedgerDates()
    setDates(d)
    return d
  }, [])

  const loadEntries = useCallback(async (date) => {
    if (!date) { setEntries([]); setSummary([]); return }
    setLoading(true)
    try {
      const [data, sum] = await Promise.all([
        getLedger({ update_date: date }),
        getLedgerSummary(date),
      ])
      setEntries(data)
      setSummary(sum)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadMeta()
    loadDates().then(d => {
      if (d.length > 0) {
        setSelectedDate(d[0])
        loadEntries(d[0])
      }
    })
  }, [])

  const handleDateChange = (date) => {
    if (!date) return
    const ds = date.format('YYYYMMDD')
    setSelectedDate(ds)
    loadEntries(ds)
  }

  const refresh = () => {
    loadDates()
    if (selectedDate) loadEntries(selectedDate)
  }

  // ─── Single entry modal ───
  const openSingleCreate = () => {
    setEditing(null)
    setModalMode('single')
    setSelectedAccount(null)
    form.resetFields()
    form.setFieldsValue({
      update_date: selectedDate ? dayjs(selectedDate, 'YYYYMMDD') : dayjs(),
      currency: 'CNY',
    })
    setModalOpen(true)
  }

  const openEdit = (record) => {
    setEditing(record)
    setModalMode('single')
    const acc = accounts.find(a => a.id === record.account_id)
    setSelectedAccount(acc)
    form.setFieldsValue({
      update_date: dayjs(record.update_date, 'YYYYMMDD'),
      account_id: record.account_id,
      asset_category_id: record.asset_category_id,
      asset_code: record.asset_code,
      asset_name: record.asset_name,
      current_value: record.current_value,
      currency: record.currency,
    })
    setModalOpen(true)
  }

  // ─── Batch entry modal ───
  const openBatchCreate = () => {
    setEditing(null)
    setModalMode('batch')
    setSelectedAccount(null)
    setBatchRows([{ key: 0 }])
    form.resetFields()
    form.setFieldsValue({
      update_date: selectedDate ? dayjs(selectedDate, 'YYYYMMDD') : dayjs(),
    })
    setModalOpen(true)
  }

  const handleAccountSelect = (accountId) => {
    const acc = accounts.find(a => a.id === accountId)
    setSelectedAccount(acc)
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      const dateStr = values.update_date.format('YYYYMMDD')

      if (modalMode === 'single') {
        const payload = {
          update_date: dateStr,
          account_id: values.account_id,
          asset_category_id: values.asset_category_id || null,
          asset_code: values.asset_code || null,
          asset_name: values.asset_name || null,
          current_value: values.current_value,
          currency: values.currency,
        }
        if (editing) {
          await updateLedgerEntry(editing.id, payload)
          message.success('记录已更新')
        } else {
          await createLedgerEntry(payload)
          message.success('记录已创建')
        }
      } else {
        // Batch mode
        const batchEntries = values.entries.map(e => ({
          asset_category_id: e.asset_category_id || null,
          asset_code: e.asset_code || null,
          asset_name: e.asset_name || null,
          current_value: e.current_value,
          currency: e.currency || 'CNY',
        }))
        await batchCreateLedger({
          update_date: dateStr,
          account_id: values.account_id,
          entries: batchEntries,
        })
        message.success(`已批量写入 ${batchEntries.length} 条记录`)
      }

      setModalOpen(false)
      setSelectedDate(dateStr)
      loadDates()
      loadEntries(dateStr)
    } catch (err) {
      if (err.response?.data?.detail) {
        message.error(err.response.data.detail)
      }
    }
  }

  const handleDelete = async (id) => {
    await deleteLedgerEntry(id)
    message.success('记录已删除')
    refresh()
  }

  const addBatchRow = () => {
    setBatchRows(prev => [...prev, { key: prev.length }])
  }

  const removeBatchRow = (index) => {
    setBatchRows(prev => prev.filter((_, i) => i !== index))
  }

  // ─── Summary cards ───
  const totalByCurrency = summary.reduce((acc, s) => {
    acc[s.currency] = (acc[s.currency] || 0) + s.total_value
    return acc
  }, {})

  // ─── Table columns ───
  const columns = [
    { title: '账户', dataIndex: 'account_name', width: 140, filters: [...new Set(entries.map(e => e.account_name))].map(n => ({ text: n, value: n })), onFilter: (v, r) => r.account_name === v },
    { title: '类型', dataIndex: 'account_type', width: 100, render: v => v === 'simple' ? <Tag color="blue">简单</Tag> : <Tag color="green">多资产</Tag> },
    { title: '资产类别', dataIndex: 'asset_category_name', width: 120, render: v => v || '-' },
    { title: '资产代码', dataIndex: 'asset_code', width: 100, render: v => v || '-' },
    { title: '资产名称', dataIndex: 'asset_name', width: 140, render: v => v || '-' },
    { title: '现值金额', dataIndex: 'current_value', width: 140, align: 'right', render: (v, r) => formatMoney(v, r.currency), sorter: (a, b) => a.current_value - b.current_value },
    { title: '币种', dataIndex: 'currency', width: 70, filters: CURRENCY_OPTIONS.map(c => ({ text: c.label, value: c.value })), onFilter: (v, r) => r.currency === v },
    {
      title: '操作', width: 120, fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} /></Tooltip>
          <Popconfirm title="确认删除？" onConfirm={() => handleDelete(record.id)}>
            <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const isMultiAsset = selectedAccount?.type === 'multi_asset'

  return (
    <>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
        <Space>
          <Typography.Title level={5} style={{ margin: 0 }}>记账宽表</Typography.Title>
          <DatePicker
            value={selectedDate ? dayjs(selectedDate, 'YYYYMMDD') : null}
            onChange={handleDateChange}
            format="YYYYMMDD"
            allowClear={false}
            style={{ width: 160 }}
          />
          {dates.length > 0 && (
            <Select
              value={selectedDate}
              onChange={(v) => { setSelectedDate(v); loadEntries(v) }}
              style={{ width: 140 }}
              options={dates.map(d => ({ value: d, label: d }))}
              placeholder="历史日期"
            />
          )}
          <Button icon={<ReloadOutlined />} onClick={refresh}>刷新</Button>
        </Space>
        <Space>
          <Button icon={<DownloadOutlined />} onClick={() => exportLedgerCSV(selectedDate)}>导出CSV</Button>
          <Button icon={<FileExcelOutlined />} onClick={() => exportLedgerExcel(selectedDate)}>导出Excel</Button>
          <Button onClick={openBatchCreate}>批量记账</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openSingleCreate}>新增记录</Button>
        </Space>
      </div>

      {/* Summary cards */}
      {Object.keys(totalByCurrency).length > 0 && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          {Object.entries(totalByCurrency).map(([cur, total]) => (
            <Col key={cur}>
              <Card size="small">
                <Statistic
                  title={`${cur} 总资产`}
                  value={total}
                  precision={2}
                  prefix={CURRENCY_SYMBOLS[cur]}
                />
              </Card>
            </Col>
          ))}
          <Col>
            <Card size="small">
              <Statistic title="账户数" value={summary.length} />
            </Card>
          </Col>
        </Row>
      )}

      {/* Data table */}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={entries}
        loading={loading}
        pagination={false}
        size="middle"
        scroll={{ x: 1000 }}
        summary={(data) => {
          const totals = {}
          data.forEach(r => {
            totals[r.currency] = (totals[r.currency] || 0) + r.current_value
          })
          return (
            <Table.Summary fixed>
              {Object.entries(totals).map(([cur, total], i) => (
                <Table.Summary.Row key={cur}>
                  <Table.Summary.Cell index={0} colSpan={5}>
                    <strong>{i === 0 ? '合计' : ''}</strong>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={5} align="right">
                    <strong>{formatMoney(total, cur)}</strong>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={6}><strong>{cur}</strong></Table.Summary.Cell>
                  <Table.Summary.Cell index={7} />
                </Table.Summary.Row>
              ))}
            </Table.Summary>
          )
        }}
      />

      {/* Create/Edit Modal */}
      <Modal
        title={modalMode === 'batch' ? '批量记账' : (editing ? '编辑记录' : '新增记录')}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        okText="确认"
        cancelText="取消"
        width={modalMode === 'batch' ? 900 : 600}
        destroyOnClose
      >
        <Form form={form} layout="vertical" preserve={false}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="update_date" label="数据更新日期" rules={[{ required: true }]}>
                <DatePicker format="YYYYMMDD" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="account_id" label="账户" rules={[{ required: true, message: '请选择账户' }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  onChange={handleAccountSelect}
                  options={accounts.map(a => ({
                    value: a.id,
                    label: `${a.name} (${a.type === 'simple' ? '简单' : '多资产'})`,
                  }))}
                  placeholder="选择账户"
                />
              </Form.Item>
            </Col>
          </Row>

          {modalMode === 'single' && (
            <>
              {isMultiAsset && (
                <Row gutter={16}>
                  <Col span={8}>
                    <Form.Item name="asset_category_id" label="资产类别">
                      <Select
                        allowClear
                        showSearch
                        optionFilterProp="label"
                        options={categories.map(c => ({ value: c.id, label: c.name }))}
                        placeholder="选择类别"
                      />
                    </Form.Item>
                  </Col>
                  <Col span={8}>
                    <Form.Item name="asset_code" label="资产代码">
                      <Input placeholder="如 510300" />
                    </Form.Item>
                  </Col>
                  <Col span={8}>
                    <Form.Item name="asset_name" label="资产名称">
                      <Input placeholder="如 沪深300ETF" />
                    </Form.Item>
                  </Col>
                </Row>
              )}
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item name="current_value" label="现值金额" rules={[{ required: true, message: '请输入金额' }]}>
                    <InputNumber style={{ width: '100%' }} precision={2} min={0} placeholder="0.00" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="currency" label="币种" rules={[{ required: true }]}>
                    <Select options={CURRENCY_OPTIONS} />
                  </Form.Item>
                </Col>
              </Row>
            </>
          )}

          {modalMode === 'batch' && isMultiAsset && (
            <>
              <Divider>资产明细</Divider>
              {batchRows.map((_, index) => (
                <Row gutter={8} key={index} style={{ marginBottom: 8 }}>
                  <Col span={5}>
                    <Form.Item name={['entries', index, 'asset_category_id']} noStyle>
                      <Select
                        allowClear
                        showSearch
                        optionFilterProp="label"
                        options={categories.map(c => ({ value: c.id, label: c.name }))}
                        placeholder="资产类别"
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={4}>
                    <Form.Item name={['entries', index, 'asset_code']} noStyle>
                      <Input placeholder="代码" />
                    </Form.Item>
                  </Col>
                  <Col span={5}>
                    <Form.Item name={['entries', index, 'asset_name']} noStyle>
                      <Input placeholder="名称" />
                    </Form.Item>
                  </Col>
                  <Col span={5}>
                    <Form.Item name={['entries', index, 'current_value']} noStyle rules={[{ required: true }]}>
                      <InputNumber placeholder="金额" style={{ width: '100%' }} precision={2} min={0} />
                    </Form.Item>
                  </Col>
                  <Col span={3}>
                    <Form.Item name={['entries', index, 'currency']} noStyle initialValue="CNY">
                      <Select options={CURRENCY_OPTIONS} style={{ width: '100%' }} />
                    </Form.Item>
                  </Col>
                  <Col span={2}>
                    {batchRows.length > 1 && (
                      <Button danger size="small" onClick={() => removeBatchRow(index)}>删</Button>
                    )}
                  </Col>
                </Row>
              ))}
              <Button type="dashed" block onClick={addBatchRow} icon={<PlusOutlined />}>
                添加一行
              </Button>
            </>
          )}

          {modalMode === 'batch' && selectedAccount && !isMultiAsset && (
            <>
              <Divider>简单账户记账</Divider>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item name={['entries', 0, 'current_value']} label="现值金额" rules={[{ required: true }]}>
                    <InputNumber style={{ width: '100%' }} precision={2} min={0} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name={['entries', 0, 'currency']} label="币种" initialValue="CNY">
                    <Select options={CURRENCY_OPTIONS} />
                  </Form.Item>
                </Col>
              </Row>
            </>
          )}
        </Form>
      </Modal>
    </>
  )
}
