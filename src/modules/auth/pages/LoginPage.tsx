import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { App as AntdApp, Button, Card, Form, Input, Typography } from "antd";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks";
import type { LoginRequest } from "../types";
import {
  getUserRoleDashboardPath,
  isPathAllowedForUserRole,
} from "../utils/role";
import "./LoginPage.scss";

type SignInLocationState = {
  from?: {
    pathname?: string;
    search?: string;
    hash?: string;
  };
};

export function LoginPage() {
  const [form] = Form.useForm<LoginRequest>();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = AntdApp.useApp();
  const { isSigningIn, signIn } = useAuth();
  const locationState = location.state as SignInLocationState | null;

  const handleSubmit = async (values: LoginRequest) => {
    try {
      const response = await signIn(values);
      const userRole = response.user?.userRole;

      if (!response.user) {
        message.success(response.message || "Dang nhap thanh cong.");
        navigate("/", { replace: true });
        return;
      }

      const requestedPath = locationState?.from?.pathname
        ? `${locationState.from.pathname}${locationState.from.search ?? ""}${
            locationState.from.hash ?? ""
          }`
        : null;
      const redirectPath =
        requestedPath && isPathAllowedForUserRole(requestedPath, userRole)
          ? requestedPath
          : getUserRoleDashboardPath(userRole) ?? "/unauthorized";

      message.success(response.message || "Dang nhap thanh cong.");
      navigate(redirectPath, { replace: true });
    } catch {
      // AuthProvider normalizes auth errors for the auth flow.
    }
  };

  return (
    <main className="login-page">
      <section className="login-page__intro">
        <div className="login-page__mark">B</div>
        <Typography.Title>Booking CMS</Typography.Title>
        <Typography.Paragraph>
          Quan ly van hanh phong, dat cho, thanh toan va khieu nai trong mot
          bang dieu khien tap trung.
        </Typography.Paragraph>
      </section>
      <Card className="login-page__card">
        <Typography.Title level={2}>Dang nhap</Typography.Title>
        <Typography.Paragraph type="secondary">
          Su dung tai khoan quan tri hoac chu phong de tiep tuc.
        </Typography.Paragraph>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark={false}
        >
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: "Vui long nhap email." },
              { type: "email", message: "Email khong hop le." },
            ]}
          >
            <Input prefix={<MailOutlined />} placeholder="email@domain.com" />
          </Form.Item>
          <Form.Item
            label="Mat khau"
            name="password"
            rules={[{ required: true, message: "Vui long nhap mat khau." }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Nhap mat khau"
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={isSigningIn}>
            Dang nhap
          </Button>
        </Form>
      </Card>
    </main>
  );
}
