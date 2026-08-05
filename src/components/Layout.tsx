import { useState } from "react";
import { Layout as AntLayout, Menu, Button, Dropdown, Grid, theme } from "antd";
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  HomeOutlined,
  BankOutlined,
  TeamOutlined,
  FileTextOutlined,
  WalletOutlined,
  SettingOutlined,
  MoreOutlined,
  BulbOutlined,
  BulbFilled,
  LogoutOutlined,
} from "@ant-design/icons";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useThemeMode } from "../hooks/useThemeMode";
import { useAuth } from "../hooks/useAuth";

const { Header, Sider, Content } = AntLayout;
const { useBreakpoint } = Grid;

const navItems = [
  { key: "/admin", icon: <HomeOutlined />, label: "ພາບລວມ" },
  { key: "/admin/rooms", icon: <BankOutlined />, label: "ຫ້ອງ" },
  { key: "/admin/tenants", icon: <TeamOutlined />, label: "ຜູ້ເຊົ່າ" },
  { key: "/admin/contracts", icon: <FileTextOutlined />, label: "ສັນຍາ" },
  { key: "/admin/payments", icon: <WalletOutlined />, label: "ບິນ/ຊຳລະ" },
];

const secondaryNavItems = [{ key: "/admin/settings", icon: <SettingOutlined />, label: "ຕັ້ງຄ່າ" }];

export function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const screens = useBreakpoint();
  const isMobile = !screens.md;
  const { isDark, toggle: toggleTheme } = useThemeMode();
  const { logout } = useAuth();
  const { token } = theme.useToken();

  const allNavItems = [...navItems, ...secondaryNavItems];
  const selectedKey =
    allNavItems.find((item) => item.key !== "/admin" && location.pathname.startsWith(item.key))?.key ??
    "/admin";

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <AntLayout style={{ minHeight: "100svh" }}>
      {!isMobile && (
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          collapsedWidth={64}
          trigger={null}
          theme={isDark ? "dark" : "light"}
          style={{
            background: token.colorBgContainer,
            borderRight: `1px solid ${token.colorBorderSecondary}`,
            position: "sticky",
            top: 0,
            height: "100svh",
            overflow: "auto",
          }}
        >
          <Link
            to="/admin"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              height: 56,
              paddingInline: collapsed ? 0 : 20,
              justifyContent: collapsed ? "center" : "flex-start",
              fontSize: 16,
              fontWeight: 600,
              color: token.colorText,
              whiteSpace: "nowrap",
              overflow: "hidden",
            }}
          >
            <img src="/icons/icon-192.png" alt="" width={28} height={28} style={{ borderRadius: 6, flexShrink: 0 }} />
            {!collapsed && "ຈັດການຫ້ອງແຖວ"}
          </Link>
          <Menu
            mode="inline"
            selectedKeys={[selectedKey]}
            items={[...navItems, { type: "divider" as const }, ...secondaryNavItems]}
            onClick={({ key }) => navigate(key)}
            style={{ borderInlineEnd: "none", background: "transparent" }}
          />
        </Sider>
      )}
      <AntLayout>
        <Header
          style={{
            display: "flex",
            alignItems: "center",
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            paddingInline: 12,
            position: "sticky",
            top: 0,
            zIndex: 10,
          }}
        >
          {isMobile ? (
            <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 16, fontWeight: 600, color: token.colorText }}>
              <img src="/icons/icon-192.png" alt="" width={24} height={24} style={{ borderRadius: 6 }} />
              ຈັດການຫ້ອງແຖວ
            </span>
          ) : (
            <Button
              type="text"
              aria-label={collapsed ? "ຂະຫຍາຍເມນູ" : "ຫຍໍ້ເມນູ"}
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed((v) => !v)}
            />
          )}
          <Button
            type="text"
            aria-label={isDark ? "ສະຫຼັບເປັນໂໝດສະຫວ່າງ" : "ສະຫຼັບເປັນໂໝດມືດ"}
            icon={isDark ? <BulbFilled /> : <BulbOutlined />}
            onClick={toggleTheme}
            style={{ marginInlineStart: "auto" }}
          />
          {isMobile && (
            <Dropdown
              menu={{
                items: secondaryNavItems,
                selectedKeys: [selectedKey],
                onClick: ({ key }) => navigate(key),
              }}
              trigger={["click"]}
            >
              <Button type="text" aria-label="ເມນູເພີ່ມເຕີມ" icon={<MoreOutlined />} />
            </Dropdown>
          )}
          <Button type="text" aria-label="ອອກຈາກລະບົບ" icon={<LogoutOutlined />} onClick={handleLogout} />
        </Header>
        <Content className="page-content" style={isMobile ? { paddingBottom: "calc(64px + env(safe-area-inset-bottom))" } : undefined}>
          <div style={{ maxWidth: 1100, margin: "0 auto" }}>
            <Outlet />
          </div>
        </Content>
      </AntLayout>

      {isMobile && (
        <nav
          style={{
            position: "fixed",
            insetInline: 0,
            bottom: 0,
            display: "flex",
            background: token.colorBgContainer,
            borderTop: `1px solid ${token.colorBorderSecondary}`,
            paddingBottom: "env(safe-area-inset-bottom)",
            zIndex: 20,
          }}
        >
          {navItems.map((item) => {
            const active = item.key === selectedKey;
            return (
              <Link
                key={item.key}
                to={item.key}
                aria-current={active ? "page" : undefined}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 2,
                  padding: "8px 2px 6px",
                  fontSize: 11,
                  lineHeight: 1.2,
                  color: active ? token.colorPrimary : token.colorTextSecondary,
                }}
              >
                <span style={{ fontSize: 18 }}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </AntLayout>
  );
}
