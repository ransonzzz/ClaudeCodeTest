import React, { useEffect, useState } from 'react'
import {
  Typography, Upload, Button, Table, InputNumber, Input, Select, Form,
  Space, message, Card, Steps, DatePicker, Row, Col, Divider,
} from 'antd'
import { UploadOutlined, PlusOutlined, DeleteOutlined, SaveOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { getAccounts, getCategories, batchCreateLedger } from '../api'

const CURRENCY_OPTIONS = [
  { value: 'CNY', label: 'CNY' },
  { value: 'HKD', label: 'HKD' },
  { value: 'USD', label: 'USD' },
]

export default function ImportPage() {
  const [accounts, setAccounts] = useState([])
  const [categories, setCategories] = useState([])
  const [step, setStep] = useState(0)
  const [imageUrl, setImageUrl] = useState(null)
  const [updateDate, setUpdateDate] = useState(dayjs())
  const [selectedAccountId, setSelectedAccountId] = useState(null)
  const [dataRows, setDataRows] = useState([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    Promise.all([getAccounts(), getCategories()]).then(([a, c]) => {
      setAccounts(a)
      setCategories(c)
    })
  }, [])

  const selectedAccount = accounts.find(a => a.id === selectedAccountId)
  const isMultiAsset = selectedAccount?.type === 'multi_asset'

  // Handle image upload - preview only (OCR placeholder)
  const handleUpload = (info) => {
    const file = info.file.originFileObj || info.file
    const reader = new FileReader()
    reader.onload = (e) => {
      setImageUrl(e.target.result)
      setStep(1)
      message.info('图片已上传。请根据图片内容，在下方手动录入数据。（OCR自动识别功能将在后续版本中支持）')
    }
    reader.readAsDataURL(file)
  }

  const addRow = () => {
    setDataRows(prev => [...prev, {
      key: Date.now(),
      asset_category_id: null,
      asset_code: '',
      asset_name: '',
      current_value: 0,
      currency: 'CNY',
    }])
  }

  const updateRow = (index, field, value) => {
    setDataRows(prev => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  const removeRow = (index) => {
    setDataRows(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    if (!selectedAccountId) { message.error('请选择账户'); return }
    if (dataRows.length === 0) { message.error('请至少添加一条数据'); return }

    const invalidRows = dataRows.filter(r => !r.current_value && r.current_value !== 0)
    if (invalidRows.length > 0) { message.error('请填写所有行的金额'); return }

    setSubmitting(true)
    try {
      const entries = dataRows.map(r => ({
        asset_category_id: r.asset_category_id || null,
        asset_code: r.asset_code || null,
        asset_name: r.asset_name || null,
        current_value: r.current_value,
        currency: r.currency,
      }))

      await batchCreateLedger({
        update_date: updateDate.format('YYYYMMDD'),
        account_id: selectedAccountId,
        entries,
      })

      message.success(`成功导入 ${entries.length} 条记录`)
      setStep(2)
    } catch (err) {
      message.error(err.response?.data?.detail || '导入失败')
    } finally {
      setSubmitting(false)
    }
  }

  const resetAll = () => {
    setStep(0)
    setImageUrl(null)
    setDataRows([])
    setSelectedAccountId(null)
  }

  const columns = [
    ...(isMultiAsset ? [
      {
        title: '资产类别', dataIndex: 'asset_category_id', width: 160,
        render: (v, _, index) => (
          <Select
            value={v}
            onChange={(val) => updateRow(index, 'asset_category_id', val)}
            options={categories.map(c => ({ value: c.id, label: c.name }))}
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="选择类别"
            style={{ width: '100%' }}
          />
        ),
      },
      {
        title: '资产代码', dataIndex: 'asset_code', width: 120,
        render: (v, _, index) => <Input value={v} onChange={e => updateRow(index, 'asset_code', e.target.value)} placeholder="代码" />,
      },
      {
        title: '资产名称', dataIndex: 'asset_name', width: 150,
        render: (v, _, index) => <Input value={v} onChange={e => updateRow(index, 'asset_name', e.target.value)} placeholder="名称" />,
      },
    ] : []),
    {
      title: '现值金额', dataIndex: 'current_value', width: 160,
      render: (v, _, index) => (
        <InputNumber value={v} onChange={val => updateRow(index, 'current_value', val)} precision={2} min={0} style={{ width: '100%' }} />
      ),
    },
    {
      title: '币种', dataIndex: 'currency', width: 100,
      render: (v, _, index) => (
        <Select value={v} onChange={val => updateRow(index, 'currency', val)} options={CURRENCY_OPTIONS} style={{ width: '100%' }} />
      ),
    },
    {
      title: '操作', width: 60,
      render: (_, __, index) => (
        <Button type="text" danger icon={<DeleteOutlined />} onClick={() => removeRow(index)} />
      ),
    },
  ]

  return (
    <>
      <Typography.Title level={5}>批量导入</Typography.Title>

      <Steps
        current={step}
        items={[
          { title: '上传图片' },
          { title: '录入数据' },
          { title: '完成' },
        ]}
        style={{ marginBottom: 24 }}
      />

      {step === 0 && (
        <Card>
          <Typography.Paragraph>
            上传您的账户截图，系统将展示图片供您参考，您可以根据图片内容手动录入数据。
          </Typography.Paragraph>
          <Upload
            accept="image/*"
            showUploadList={false}
            beforeUpload={() => false}
            onChange={handleUpload}
            maxCount={1}
          >
            <Button icon={<UploadOutlined />} size="large" type="primary">
              上传账户截图
            </Button>
          </Upload>
          <Divider>或</Divider>
          <Button onClick={() => setStep(1)}>跳过图片上传，直接录入数据</Button>
        </Card>
      )}

      {step === 1 && (
        <>
          {imageUrl && (
            <Card style={{ marginBottom: 16 }}>
              <Typography.Text strong>参考图片：</Typography.Text>
              <div style={{ marginTop: 8, maxHeight: 400, overflow: 'auto', border: '1px solid #d9d9d9', borderRadius: 4, padding: 8 }}>
                <img src={imageUrl} alt="uploaded" style={{ maxWidth: '100%' }} />
              </div>
            </Card>
          )}

          <Card>
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={8}>
                <Typography.Text strong>数据更新日期：</Typography.Text>
                <DatePicker
                  value={updateDate}
                  onChange={setUpdateDate}
                  format="YYYYMMDD"
                  style={{ width: '100%', marginTop: 4 }}
                />
              </Col>
              <Col span={8}>
                <Typography.Text strong>账户：</Typography.Text>
                <Select
                  value={selectedAccountId}
                  onChange={setSelectedAccountId}
                  options={accounts.map(a => ({
                    value: a.id,
                    label: `${a.name} (${a.type === 'simple' ? '简单' : '多资产'})`,
                  }))}
                  showSearch
                  optionFilterProp="label"
                  placeholder="选择账户"
                  style={{ width: '100%', marginTop: 4 }}
                />
              </Col>
            </Row>

            <Divider>数据录入</Divider>

            <Table
              rowKey="key"
              columns={columns}
              dataSource={dataRows}
              pagination={false}
              size="small"
              locale={{ emptyText: '暂无数据，请点击下方按钮添加' }}
            />

            <Space style={{ marginTop: 16 }}>
              <Button icon={<PlusOutlined />} onClick={addRow}>添加一行</Button>
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSubmit} loading={submitting} disabled={dataRows.length === 0}>
                确认导入
              </Button>
            </Space>
          </Card>
        </>
      )}

      {step === 2 && (
        <Card style={{ textAlign: 'center', padding: 40 }}>
          <Typography.Title level={3} style={{ color: '#52c41a' }}>导入成功！</Typography.Title>
          <Typography.Paragraph>数据已成功写入记账宽表。</Typography.Paragraph>
          <Space>
            <Button type="primary" onClick={resetAll}>继续导入</Button>
            <Button onClick={() => window.location.href = '/'}>返回记账宽表</Button>
          </Space>
        </Card>
      )}
    </>
  )
}
