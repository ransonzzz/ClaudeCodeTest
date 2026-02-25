import React from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Typography } from 'antd'
import {
  BookOutlined,
  BankOutlined,
  AppstoreOutlined,
  ImportOutlined,
} from '@ant-design/icons'
import LedgerPage from './pages/LedgerPage'
import AccountsPage from './pages/AccountsPage'
import CategoriesPage from './pages/CategoriesPage'
import ImportPage from './pages/ImportPage'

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
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', borderBottom: '1px solid #f0f0f0' }}>
          <Typography.Title level={4} style={{ margin: 0, lineHeight: '64px' }}>
            家庭资产管理和配置系统 V1.0
          </Typography.Title>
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
