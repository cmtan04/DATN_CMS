import {
  BankOutlined,
  CalendarOutlined,
  DashboardOutlined,
  DollarOutlined,
  LockOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import {
  App as AntdApp,
  Alert,
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  Typography,
} from "antd";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ThemeToggle } from "@shared/components/ThemeToggle";
import { getAccountLock } from "../../api/auth.errors";
import { useAuth } from "../../hooks";
import type { AccountLock, LoginRequest } from "../../types";
import {
  getUserRoleDashboardPath,
  getUserRoleName,
  isPathAllowedForUserRole,
} from "../../utils/role";
import { BlockedAccount } from "./BlockedAccount";
import "./styles.scss";

type SignInLocationState = {
  from?: {
    pathname?: string;
    search?: string;
    hash?: string;
  };
};

/** The account was not judged, so what was known of it still holds. */
const isUnanswered = (error: unknown) => {
  if (!axios.isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === undefined || status === 429 || status >= 500;
};

export function LoginPage() {
  const [form] = Form.useForm<LoginRequest>();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = AntdApp.useApp();
  const { isSigningIn, signIn, authError, clearError } = useAuth();
  // In memory only: asking for unlocking needs the password again.
  const [blocked, setBlocked] = useState<{ credentials: LoginRequest; lock: AccountLock }>();
  const wasBlocked = useRef(false);
  const locationState = location.state as SignInLocationState | null;

  useEffect(() => {
    if (wasBlocked.current && !blocked) form.focusField("email");
    wasBlocked.current = Boolean(blocked);
  }, [blocked, form]);

  const handleSubmit = async (values: LoginRequest) => {
    const credentials = { ...values, email: values.email.trim() };
    try {
      const response = await signIn(credentials);
      const user = response.user;
      const userRole = user?.userRole;
      const roleName = getUserRoleName(userRole);

      if (!roleName) {
        return;
      }

      message.success("Đăng nhập thành công.");

      const requestedPath = locationState?.from?.pathname
        ? `${locationState.from.pathname}${locationState.from.search ?? ""}${
            locationState.from.hash ?? ""
          }`
        : null;

      const redirectPath =
        requestedPath && isPathAllowedForUserRole(requestedPath, userRole)
          ? requestedPath
          : (getUserRoleDashboardPath(userRole) ?? "/login");

      navigate(redirectPath, { replace: true });
    } catch (error) {
      // Error message is displayed via authError and Alert component
      const lock = getAccountLock(error);
      if (lock) {
        // It says so itself, with the reason.
        clearError();
        if (blocked) message.info("Tài khoản vẫn đang bị khóa.");
        // The form keeps its values while it is not shown.
        form.setFieldValue("password", undefined);
        setBlocked({ credentials, lock });
      } else if (!isUnanswered(error)) {
        setBlocked(undefined);
      }
    }
  };

  return (
    <main className="login-page">
      <div className="login-page__theme-toggle">
        <ThemeToggle tooltipPlacement="left" size="large" />
      </div>

      {/* Background Layer: Simulated Hospitality CMS Dashboard */}
      <div className="login-page__dashboard-bg" aria-hidden="true">
        <aside className="login-page__mock-sidebar">
          <div className="login-page__mock-brand">
            <div className="login-page__mock-brand-icon">S</div>
            <span>StayHub CMS</span>
          </div>
          <nav className="login-page__mock-nav">
            <div className="login-page__mock-nav-item active">
              <DashboardOutlined /> Tổng quan điều hành
            </div>
            <div className="login-page__mock-nav-item">
              <BankOutlined /> Địa điểm & Phòng
            </div>
            <div className="login-page__mock-nav-item">
              <CalendarOutlined /> Lịch đặt chỗ
            </div>
            <div className="login-page__mock-nav-item">
              <TeamOutlined /> Quản lý khách hàng
            </div>
            <div className="login-page__mock-nav-item">
              <DollarOutlined /> Báo cáo doanh thu
            </div>
          </nav>
        </aside>

        <section className="login-page__mock-main">
          <header className="login-page__mock-header">
            <div className="login-page__mock-title-bar">
              <span className="login-page__mock-breadcrumb">StayHub CMS / Tổng quan</span>
              <div className="login-page__mock-pill">Kỳ vận hành: 05/2026</div>
            </div>
          </header>

          <div className="login-page__mock-stats">
            <div className="login-page__mock-stat-card">
              <span className="stat-label">Doanh thu tháng</span>
              <strong className="stat-value">1.25 tỷ VNĐ</strong>
              <span className="stat-delta positive">+14.2% so với tháng trước</span>
            </div>
            <div className="login-page__mock-stat-card">
              <span className="stat-label">Tỷ lệ lấp đầy</span>
              <strong className="stat-value">87.5%</strong>
              <span className="stat-delta positive">Đạt mục tiêu 85%</span>
            </div>
            <div className="login-page__mock-stat-card">
              <span className="stat-label">Đơn đặt mới</span>
              <strong className="stat-value">342 đơn</strong>
              <span className="stat-delta">+8 đơn trong 1h qua</span>
            </div>
            <div className="login-page__mock-stat-card">
              <span className="stat-label">Khách check-in hôm nay</span>
              <strong className="stat-value">28 khách</strong>
              <span className="stat-delta">19 đã nhận phòng</span>
            </div>
          </div>

          <div className="login-page__mock-content-row">
            <div className="login-page__mock-chart-card">
              <div className="chart-header">Xu hướng tăng trưởng doanh thu & công suất phòng</div>
              <div className="chart-bars">
                <div className="bar" style={{ height: "45%" }} />
                <div className="bar" style={{ height: "60%" }} />
                <div className="bar" style={{ height: "78%" }} />
                <div className="bar" style={{ height: "92%" }} />
                <div className="bar" style={{ height: "70%" }} />
                <div className="bar" style={{ height: "85%" }} />
                <div className="bar" style={{ height: "100%" }} />
              </div>
            </div>
            <div className="login-page__mock-table-card">
              <div className="table-header">Danh sách phòng cần xử lý nhanh</div>
              <div className="mock-row">
                <span>Phòng Suite #502</span>
                <span className="badge warning">Đang dọn dẹp</span>
              </div>
              <div className="mock-row">
                <span>Deluxe Twin #304</span>
                <span className="badge success">Đã xác nhận</span>
              </div>
              <div className="mock-row">
                <span>Superior Queen #201</span>
                <span className="badge info">Chờ thanh toán</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Frosted Glass Overlay */}
      <div className="login-page__backdrop" aria-hidden="true" />

      {/* Foreground Layer: Centered Clean Login Card */}
      <div className="login-page__foreground">
        <Card className="login-page__card" variant="borderless">
          <div className="login-page__header">
            <div className="login-page__brand-badge">
              <BankOutlined />
            </div>
            <Typography.Title level={2} className="login-page__title">
              StayHub CMS
            </Typography.Title>
            <Typography.Paragraph className="login-page__subtitle">
              Cổng đăng nhập Quản trị viên & Đối tác lưu trú
            </Typography.Paragraph>
          </div>

          {authError && (
            <Alert
              title={authError}
              type="error"
              showIcon
              closable
              onClose={clearError}
              style={{ marginBottom: 16 }}
            />
          )}

          {blocked ? (
            <BlockedAccount
              credentials={blocked.credentials}
              lock={blocked.lock}
              isChecking={isSigningIn}
              onAsk={clearError}
              onAsked={(unlockRequest) =>
                setBlocked({ ...blocked, lock: { ...blocked.lock, unlockRequest } })
              }
              onCheck={() => void handleSubmit(blocked.credentials)}
              onLeave={() => {
                clearError();
                form.resetFields();
                setBlocked(undefined);
              }}
            />
          ) : (
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              requiredMark={false}
              initialValues={{ rememberMe: true }}
              className="login-page__form"
            >
              <Form.Item
                label={<span className="login-page__label">Tài khoản / Email đăng nhập</span>}
                name="email"
                normalize={(value: string) =>
                  typeof value === "string" ? value.trim() : value
                }
                rules={[
                  { required: true, message: "Vui lòng nhập email đăng nhập." },
                  { type: "email", message: "Email không đúng định dạng." },
                ]}
              >
                <Input
                  prefix={<MailOutlined className="login-page__input-icon" />}
                  placeholder="admin@stayhub.vn hoặc tài khoản chủ cơ sở"
                  onChange={clearError}
                  allowClear
                  autoComplete="email"
                  size="large"
                />
              </Form.Item>

              <Form.Item
                label={<span className="login-page__label">Mật khẩu</span>}
                name="password"
                rules={[{ required: true, message: "Vui lòng nhập mật khẩu." }]}
              >
                <Input.Password
                  prefix={<LockOutlined className="login-page__input-icon" />}
                  placeholder="Nhập mật khẩu"
                  onChange={clearError}
                  allowClear
                  autoComplete="current-password"
                  size="large"
                />
              </Form.Item>

              <div className="login-page__options-row">
                <Form.Item name="rememberMe" valuePropName="checked" noStyle>
                  <Checkbox className="login-page__remember">Ghi nhớ đăng nhập</Checkbox>
                </Form.Item>
                <Link to="/forgot-password" className="login-page__forgot-link">
                  Quên mật khẩu?
                </Link>
              </div>

              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={isSigningIn}
                className="login-page__submit-btn"
              >
                Đăng nhập hệ thống
              </Button>

            </Form>
          )}

          <footer className="login-page__footer">
            <div className="login-page__security-badge">
              <SafetyCertificateOutlined /> Bảo mật SSL 256-bit chuẩn Doanh nghiệp
            </div>
            <div className="login-page__status-pill">
              <span className="login-page__status-dot" />
              <span>Hệ thống vận hành ổn định (99.9%)</span>
            </div>
          </footer>
        </Card>

        <div className="login-page__bottom-bar">
          <p>© 2026 StayHub Platform. Bảo lưu mọi quyền.</p>
        </div>
      </div>
    </main>
  );
}
