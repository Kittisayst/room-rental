import { Layout as AntLayout, Menu } from "antd";
import { Link, Outlet, useLocation } from "react-router-dom";

const { Header, Content } = AntLayout;

const navItems = [
  { key: "/", label: <Link to="/">ພາບລວມ</Link> },
  { key: "/tenants", label: <Link to="/tenants">ຜູ້ເຊົ່າ</Link> },
  { key: "/contracts", label: <Link to="/contracts">ສັນຍາ</Link> },
  { key: "/payments", label: <Link to="/payments">ບິນ/ຊຳລະ</Link> },
];

export function Layout() {
  const location = useLocation();
  const selectedKey =
    navItems.find((item) => item.key !== "/" && location.pathname.startsWith(item.key))?.key ??
    "/";

  return (
    <AntLayout style={{ minHeight: "100vh" }}>
      <Header
        style={{
          display: "flex",
          alignItems: "center",
          gap: 24,
          background: "#fff",
          borderBottom: "1px solid #f0f0f0",
          paddingInline: 24,
        }}
      >
        <Link to="/" style={{ fontSize: 18, fontWeight: 600, color: "#1f1f1f", whiteSpace: "nowrap" }}>
          ຈັດການຫ້ອງແຖວ
        </Link>
        <Menu
          mode="horizontal"
          selectedKeys={[selectedKey]}
          items={navItems}
          style={{ flex: 1, minWidth: 0, borderBottom: "none" }}
        />
      </Header>
      <Content style={{ padding: 24 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <Outlet />
        </div>
      </Content>
    </AntLayout>
  );
}
