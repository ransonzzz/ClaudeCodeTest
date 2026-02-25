import React, { useRef } from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Typography, Button, Space, Upload, message, Tooltip } from 'antd'
import {
  BookOutlined,
  BankOutlined,
  AppstoreOutlined,
  ImportOutlined,
  CloudDownloadOutlined,
  CloudUploadOutlined,
} from '@ant-design/icons'
import LedgerPage from './pages/LedgerPage'
import AccountsPage from './pages/AccountsPage'
import CategoriesPage from './pages/CategoriesPage'
import ImportPage from './pages/ImportPage'
import { exportAllData, importAllData } from './api'

const { Header, Sider, Content } = Layout

const menuItems = [
  { key: '/', icon: <BookOutlined />, label: '记账宽表' },
  { key: '/accounts', icon: <BankOutlined />, label: '账户管理' },
  { key: '/categories', icon: <AppstoreOutlined />, label: '资产类别管理' },
  { key: '/import', icon: <ImportOutlined />, label: '批量导入' },
]

export default function App() {
  const navigate = useNavigate()
  const location = useLocation()

  const handleRestore = async (info) => {
    const file = info.file.originFileObj || info.file
    const text = await file.text()
    try {
      await importAllData(text)
      message.success('数据恢复成功！页面将刷新...')
      setTimeout(() => window.location.reload(), 1000)
    } catch (e) {
      message.error('数据恢复失败：' + e.message)
    }
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={200} theme="dark">
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography.Title level={4} style={{ color: '#fff', margin: 0, whiteSpace: 'nowrap' }}>
            家庭资产管理
          </Typography.Title>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
        <div style={{ padding: '24px 16px', borderTop: '1px solid #303030' }}>
          <Space direction="vertical" style={{ width: '100%' }} size="small">
            <Tooltip title="将所有数据导出为JSON备份文件" placement="right">
              <Button
                block
                size="small"
                icon={<CloudDownloadOutlined />}
                onClick={exportAllData}
                style={{ color: '#aaa', borderColor: '#555' }}
              >
                备份数据
              </Button>
            </Tooltip>
            <Upload accept=".json" showUploadList={false} beforeUpload={() => false} onChange={handleRestore} maxCount={1}>
              <Tooltip title="从JSON备份文件恢复数据" placement="right">
                <Button block size="small" icon={<CloudUploadOutlined />} style={{ color: '#aaa', borderColor: '#555' }}>
                  恢复数据
                </Button>
              </Tooltip>
            </Upload>
          </Space>
        </div>
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            家庭资产管理和配置系统 V1.0
          </Typography.Title>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            数据存储在本地浏览器中，请定期备份
          </Typography.Text>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: '#fff', borderRadius: 8, overflow: 'auto' }}>
          <Routes>
            <Route path="/" element={<LedgerPage />} />
            <Route path="/accounts" element={<AccountsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/import" element={<ImportPage />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}
