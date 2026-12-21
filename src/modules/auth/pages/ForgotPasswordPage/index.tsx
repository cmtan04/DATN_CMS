import {
  ArrowLeftOutlined,
  LockOutlined,
  MailOutlined,
  SafetyOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Form,
  Input,
  Result,
  Steps,
  Typography,
} from "antd";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../../api/auth.api";
import { getAuthErrorMessage } from "../../api/auth.errors";
import {
  EMAIL_MAX_LENGTH,
  OTP_REGEX,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_REGEX,
  PASSWORD_RULE_MESSAGE,
} from "../../constants/validation";
import { useOtpCooldown } from "../../hooks";
import { ThemeToggle } from "@shared/components/ThemeToggle";
import "./styles.scss";

type RecoveryStep = 0 | 1 | 2 | 3;

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const [emailForm] = Form.useForm<{ email: string }>();
  const [otpForm] = Form.useForm<{ otp: string }>();
  const [passwordForm] = Form.useForm<{
    password: string;
    confirmPassword: string;
  }>();

  const [step, setStep] = useState<RecoveryStep>(0);
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { secondsLeft, isCoolingDown, startCooldown } = useOtpCooldown();

  const handleSendOtp = async (values: { email: string }) => {
    const normalizedEmail = values.email.trim();
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      await authApi.sendOtp({ email: normalizedEmail, purpose: "RESET" });
      setEmail(normalizedEmail);
      startCooldown();
      setStep(1);
      message.success("Mã OTP đặt lại mật khẩu đã được gửi về email.");
    } catch (error) {
      setErrorMsg(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!email || isCoolingDown) {
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      await authApi.sendOtp({ email, purpose: "RESET" });
      startCooldown();
      message.success("Đã gửi lại mã OTP mới.");
    } catch (error) {
      setErrorMsg(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (values: { otp: string }) => {
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const result = await authApi.verifyOtp({
        email,
        otp: values.otp.trim(),
        purpose: "RESET",
      });
      if (!result.resetToken) {
        throw new Error("Không nhận được mã xác thực đặt lại mật khẩu.");
      }
      setResetToken(result.resetToken);
      setStep(2);
    } catch (error) {
      setErrorMsg(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (values: {
    password: string;
    confirmPassword: string;
  }) => {
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      await authApi.resetPassword({
        resetToken,
        password: values.password,
      });
      setStep(3);
    } catch (error) {
      setErrorMsg(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-subpage">
      <div className="auth-subpage__theme-toggle">
        <ThemeToggle />
      </div>
      <Card className="auth-subpage__card" variant="borderless">
        <div className="auth-subpage__header">
          <Typography.Title level={3} className="auth-subpage__title">
            Khôi phục mật khẩu CMS
          </Typography.Title>
          <Typography.Paragraph className="auth-subpage__subtitle">
            Xác thực qua Email OTP để đặt lại mật khẩu tài khoản quản trị hoặc chủ cơ sở
          </Typography.Paragraph>
        </div>

        {step < 3 && (
          <Steps
            current={step}
            size="small"
            className="auth-subpage__steps"
            items={[
              { title: "Nhập email" },
              { title: "Xác thực OTP" },
              { title: "Mật khẩu mới" },
            ]}
          />
        )}

        {errorMsg && (
          <Alert
            title={errorMsg}
            type="error"
            showIcon
            closable
            onClose={() => setErrorMsg("")}
            style={{ marginBottom: 16 }}
          />
        )}

        {step === 0 && (
          <Form
            form={emailForm}
            layout="vertical"
            requiredMark={false}
            initialValues={{ email }}
            onFinish={(values) => void handleSendOtp(values)}
          >
            <Form.Item
              label="Email đã đăng ký"
              name="email"
              normalize={(value: string) =>
                typeof value === "string" ? value.trim() : value
              }
              rules={[
                { required: true, message: "Vui lòng nhập email đã đăng ký." },
                { type: "email", message: "Email không đúng định dạng." },
                {
                  max: EMAIL_MAX_LENGTH,
                  message: `Email tối đa ${EMAIL_MAX_LENGTH} ký tự.`,
                },
              ]}
            >
              <Input
                prefix={<MailOutlined />}
                maxLength={EMAIL_MAX_LENGTH}
                placeholder="admin@stayhub.vn"
                size="large"
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              loading={isSubmitting}
            >
              Gửi mã OTP
            </Button>

            <div className="auth-subpage__footer-link">
              <Link to="/login">
                <ArrowLeftOutlined /> Quay lại đăng nhập
              </Link>
            </div>
          </Form>
        )}

        {step === 1 && (
          <Form
            form={otpForm}
            layout="vertical"
            requiredMark={false}
            onFinish={(values) => void handleVerifyOtp(values)}
          >
            <Typography.Paragraph type="secondary">
              Mã OTP 6 chữ số (hiệu lực 5 phút) đã gửi tới <strong>{email}</strong>.
            </Typography.Paragraph>

            <Form.Item
              label="Mã OTP 6 chữ số"
              name="otp"
              rules={[
                { required: true, message: "Vui lòng nhập mã OTP." },
                {
                  pattern: OTP_REGEX,
                  message: "Mã OTP phải gồm đúng 6 chữ số.",
                },
              ]}
            >
              <Input
                prefix={<SafetyOutlined />}
                maxLength={6}
                inputMode="numeric"
                placeholder="Nhập 6 chữ số"
                size="large"
              />
            </Form.Item>

            <div className="auth-subpage__actions">
              <Button
                onClick={() => {
                  setErrorMsg("");
                  setStep(0);
                }}
              >
                Quay lại
              </Button>
              <Button
                onClick={() => void handleResendOtp()}
                disabled={isCoolingDown || isSubmitting}
              >
                {isCoolingDown
                  ? `Gửi lại mã (${secondsLeft}s)`
                  : "Gửi lại mã OTP"}
              </Button>
              <Button type="primary" htmlType="submit" loading={isSubmitting}>
                Xác thực OTP
              </Button>
            </div>
          </Form>
        )}

        {step === 2 && (
          <Form
            form={passwordForm}
            layout="vertical"
            requiredMark={false}
            onFinish={(values) => void handleResetPassword(values)}
          >
            <Form.Item
              label="Mật khẩu mới"
              name="password"
              validateFirst
              rules={[
                { required: true, message: "Vui lòng nhập mật khẩu mới." },
                { min: PASSWORD_MIN_LENGTH, message: PASSWORD_RULE_MESSAGE },
                {
                  max: PASSWORD_MAX_LENGTH,
                  message: `Mật khẩu tối đa ${PASSWORD_MAX_LENGTH} ký tự.`,
                },
                { pattern: PASSWORD_REGEX, message: PASSWORD_RULE_MESSAGE },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Tối thiểu 6 ký tự, gồm chữ và số"
                size="large"
                autoComplete="new-password"
              />
            </Form.Item>

            <Form.Item
              label="Xác nhận mật khẩu mới"
              name="confirmPassword"
              dependencies={["password"]}
              rules={[
                {
                  required: true,
                  message: "Vui lòng xác nhận mật khẩu mới.",
                },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("password") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error("Mật khẩu xác nhận không khớp."),
                    );
                  },
                }),
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Nhập lại mật khẩu mới"
                size="large"
                autoComplete="new-password"
              />
            </Form.Item>

            <div className="auth-subpage__actions">
              <Button
                onClick={() => {
                  setErrorMsg("");
                  setStep(1);
                }}
              >
                Quay lại
              </Button>
              <Button type="primary" htmlType="submit" loading={isSubmitting}>
                Đặt lại mật khẩu
              </Button>
            </div>
          </Form>
        )}

        {step === 3 && (
          <Result
            status="success"
            title="Đặt lại mật khẩu thành công"
            subTitle="Bạn có thể đăng nhập lại vào StayHub Web CMS bằng mật khẩu mới."
            extra={
              <Button
                type="primary"
                size="large"
                onClick={() => navigate("/login", { replace: true })}
              >
                Quay lại đăng nhập
              </Button>
            }
          />
        )}
      </Card>
    </main>
  );
}
