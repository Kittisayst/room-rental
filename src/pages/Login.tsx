import { useState } from "react";
import { App, Button, Card, Form, Input, Typography } from "antd";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ApiError } from "../lib/api";

const { Title } = Typography;

interface LoginFormValues {
  Username: string;
  Password: string;
}

export function Login() {
  const { message } = App.useApp();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? "/admin";

  const onSubmit = async (values: LoginFormValues) => {
    setLoading(true);
    try {
      await login(values.Username, values.Password);
      navigate(from, { replace: true });
    } catch (err) {
      message.error(err instanceof ApiError ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100svh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <Card style={{ width: "min(360px, 100%)" }}>
        <Title level={4} style={{ textAlign: "center", marginTop: 0 }}>
          ເຂົ້າສູ່ລະບົບ
        </Title>
        <Form layout="vertical" onFinish={onSubmit}>
          <Form.Item name="Username" label="ຊື່ຜູ້ໃຊ້" rules={[{ required: true, message: "ກະລຸນາລະບຸຊື່ຜູ້ໃຊ້" }]}>
            <Input autoFocus />
          </Form.Item>
          <Form.Item name="Password" label="ລະຫັດຜ່ານ" rules={[{ required: true, message: "ກະລຸນາລະບຸລະຫັດຜ່ານ" }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" loading={loading} block>
              ເຂົ້າສູ່ລະບົບ
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
