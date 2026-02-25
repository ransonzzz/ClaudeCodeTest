import React, { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Space, Popconfirm, message, Typography } from 'antd'
import { PlusOutlined, DownloadOutlined } from '@ant-design/icons'
import { getCategories, createCategory, updateCategory, deleteCategory, exportCategoriesCSV } from '../api'

export default function CategoriesPage() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form] = Form.useForm()

  const load = async () => {
    setLoading(true)
    try {
      setCategories(await getCategories())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    setModalOpen(true)
  }

  const openEdit = (record) => {
    setEditing(record)
    form.setFieldsValue({ name: record.name })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    if (editing) {
      await updateCategory(editing.id, values)
      message.success('资产类别已更新')
    } else {
      await createCategory(values)
      message.success('资产类别已创建')
    }
    setModalOpen(false)
    load()
  }

  const handleDelete = async (id) => {
    await deleteCategory(id)
    message.success('资产类别已删除')
    load()
  }

  const columns = [
    { title: '资产类别ID', dataIndex: 'id', width: 100 },
    { title: '资产类别名称', dataIndex: 'name' },
    { title: '建立日期', dataIndex: 'created_date', width: 120 },
    {
      title: '操作', width: 160,
      render: (_, record) => (
        <Space>
          <Button size="small" onClick={() => openEdit(record)}>编辑</Button>
          <Popconfirm title="确认删除此资产类别？" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={5} style={{ margin: 0 }}>资产类别维表</Typography.Title>
        <Space>
          <Button icon={<DownloadOutlined />} onClick={exportCategoriesCSV}>导出CSV</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增类别</Button>
        </Space>
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={categories}
        loading={loading}
        pagination={false}
        size="middle"
      />

      <Modal
        title={editing ? '编辑资产类别' : '新增资产类别'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        okText="确认"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="资产类别名称" rules={[{ required: true, message: '请输入资产类别名称' }]}>
            <Input placeholder="如：沪深300、黄金、纳斯达克100" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
