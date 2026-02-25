import React, { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Select, Space, Popconfirm, message, Typography } from 'antd'
import { PlusOutlined, DownloadOutlined } from '@ant-design/icons'
import { getAccounts, createAccount, updateAccount, deleteAccount, exportAccountsCSV } from '../api'

export default function AccountsPage() {
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form] = Form.useForm()

  const load = async () => {
    setLoading(true)
    try {
      setAccounts(await getAccounts())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({ type: 'multi_asset' })
    setModalOpen(true)
  }

  const openEdit = (record) => {
    setEditing(record)
    form.setFieldsValue({ name: record.name, type: record.type })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    if (editing) {
      await updateAccount(editing.id, values)
      message.success('账户已更新')
    } else {
      await createAccount(values)
      message.success('账户已创建')
    }
    setModalOpen(false)
    load()
  }

  const handleDelete = async (id) => {
    await deleteAccount(id)
    message.success('账户已删除')
    load()
  }

  const columns = [
    { title: '账户ID', dataIndex: 'id', width: 80 },
    { title: '账户名称', dataIndex: 'name' },
    {
      title: '账户类型', dataIndex: 'type', width: 120,
      render: (v) => v === 'simple' ? '简单账户' : '多资产账户',
    },
    { title: '建立日期', dataIndex: 'created_date', width: 120 },
    {
      title: '操作', width: 160,
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openEdit(record)}>编辑</Button>
          <Popconfirm title="确认删除此账户？删除后相关记账数据也将被删除。" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={5} style={{ margin: 0 }}>账户维表</Typography.Title>
        <Space>
          <Button icon={<DownloadOutlined />} onClick={exportAccountsCSV}>导出CSV</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增账户</Button>
        </Space>
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={accounts}
        loading={loading}
        pagination={false}
        size="middle"
      />

      <Modal
        title={editing ? '编辑账户' : '新增账户'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        okText="确认"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="账户名称" rules={[{ required: true, message: '请输入账户名称' }]}>
            <Input placeholder="如：华泰证券、富途证券-港股" />
          </Form.Item>
          <Form.Item name="type" label="账户类型" rules={[{ required: true }]}>
            <Select options={[
              { value: 'simple', label: '简单账户（只记总额）' },
              { value: 'multi_asset', label: '多资产账户（细分到具体资产）' },
            ]} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
