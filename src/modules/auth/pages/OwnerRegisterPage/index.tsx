import {
  ArrowLeftOutlined,
  BankOutlined,
  EnvironmentOutlined,
  LinkOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  SafetyOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Col,
  Form,
  Input,
  Result,
  Row,
  Steps,
  Typography,
} from "antd";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../../api/auth.api";
import { getAuthErrorMessage } from "../../api/auth.errors";
import {
  BUSINESS_ADDRESS_MAX_LENGTH,
  BUSINESS_NAME_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  FULL_NAME_MAX_LENGTH,
  IDENTITY_DOC_URL_MAX_LENGTH,
  OTP_REGEX,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_REGEX,
  PASSWORD_RULE_MESSAGE,
  PHONE_MAX_LENGTH,
  PHONE_REGEX,
  PHONE_RULE_MESSAGE,
} from "../../constants/validation";
import { useOtpCooldown } from "../../hooks";
import type { OwnerRegisterRequest } from "../../types";
import { ThemeToggle } from "@shared/components/ThemeToggle";
import "./styles.scss";

type RegisterStep = 0 | 1 | 2;

interface OwnerRegisterFormValues {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
  businessName: string;
  businessAddress: string;
  identityDocUrl?: string;
  description?: string;
}

export function OwnerRegisterPage() {
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<OwnerRegisterFormValues>();
  const [otpForm] = Form.useForm<{ otp: string }>();

  const [step, setStep] = useState<RegisterStep>(0);
  const [draftValues, setDraftValues] =
    useState<OwnerRegisterFormValues | null>(null);
  const [applicationId, setApplicationId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { secondsLeft, isCoolingDown, startCooldown } = useOtpCooldown();

  const handleRequestOtp = async (values: OwnerRegisterFormValues) => {
    const cleanedDraft: OwnerRegisterFormValues = {
      ...values,
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      phoneNumber: values.phoneNumber.trim(),
      businessName: values.businessName.trim(),
      businessAddress: values.businessAddress.trim(),
      identityDocUrl: values.identityDocUrl?.trim() || undefined,
      description: values.description?.trim() || undefined,
    };

    setErrorMsg("");
    setIsSubmitting(true);

    try {
      await authApi.sendOtp({
        email: cleanedDraft.email,
        purpose: "OWN",
      });
      setDraftValues(cleanedDraft);
      startCooldown();
      setStep(1);
      message.success("Mã OTP xác thực Chủ cơ sở đã được gửi về email.");
    } catch (error) {
      setErrorMsg(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!draftValues?.email || isCoolingDown) {
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      await authApi.sendOtp({
        email: draftValues.email,
        purpose: "OWN",
      });
      startCooldown();
      message.success("Đã gửi lại mã OTP mới.");
    } catch (error) {
      setErrorMsg(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteRegistration = async (values: { otp: string }) => {
    if (!draftValues) {
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const verifyResult = await authApi.verifyOtp({
        email: draftValues.email,
        otp: values.otp.trim(),
        purpose: "OWN",
      });

      if (!verifyResult.resetToken) {
        throw new Error("Không nhận được mã xác thực đăng ký Chủ cơ sở.");
      }

      const payload: OwnerRegisterRequest = {
        fullName: draftValues.fullName,
        email: draftValues.email,
        phoneNumber: draftValues.phoneNumber,
        password: draftValues.password,
        businessName: draftValues.businessName,
        businessAddress: draftValues.businessAddress,
        ...(draftValues.identityDocUrl
          ? { identityDocUrl: draftValues.identityDocUrl }
          : {}),
        ...(draftValues.description
          ? { description: draftValues.description }
          : {}),
        verificationToken: verifyResult.resetToken,
      };

      const registered = await authApi.ownerRegister(payload);
      setApplicationId(registered.applicationId);
      setStep(2);
    } catch (error) {
      setErrorMsg(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="owner-register-page">
      <div className="owner-register-page__theme-toggle">
        <ThemeToggle />
      </div>
      <Card className="owner-register-page__card" variant="borderless">
        <div className="owner-register-page__header">
          <Typography.Title level={3} className="owner-register-page__title">
            Đăng ký trở thành Chủ cơ sở
          </Typography.Title>
          <Typography.Paragraph className="owner-register-page__subtitle">
            Gửi hồ sơ đối tác lưu trú để Quản trị viên StayHub xét duyệt
          </Typography.Paragraph>
        </div>

        {step < 2 && (
          <Steps
            current={step}
            size="small"
            className="owner-register-page__steps"
            items={[
              { title: "Thông tin hồ sơ" },
              { title: "Xác thực Email OTP" },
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
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={draftValues ?? undefined}
            onFinish={(values) => void handleRequestOtp(values)}
          >
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Họ và tên"
                  name="fullName"
                  rules={[
                    {
                      required: true,
                      whitespace: true,
                      message: "Vui lòng nhập họ và tên.",
                    },
                    {
                      max: FULL_NAME_MAX_LENGTH,
                      message: `Họ và tên tối đa ${FULL_NAME_MAX_LENGTH} ký tự.`,
                    },
                  ]}
                >
                  <Input
                    prefix={<UserOutlined />}
                    maxLength={FULL_NAME_MAX_LENGTH}
                    placeholder="Nguyễn Văn Chủ"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12}>
                <Form.Item
                  label="Số điện thoại"
                  name="phoneNumber"
                  normalize={(value: string) =>
                    typeof value === "string" ? value.trim() : value
                  }
                  rules={[
                    {
                      required: true,
                      whitespace: true,
                      message: "Vui lòng nhập số điện thoại.",
                    },
                    {
                      max: PHONE_MAX_LENGTH,
                      message: `Số điện thoại tối đa ${PHONE_MAX_LENGTH} ký tự.`,
                    },
                    { pattern: PHONE_REGEX, message: PHONE_RULE_MESSAGE },
                  ]}
                >
                  <Input
                    prefix={<PhoneOutlined />}
                    maxLength={PHONE_MAX_LENGTH}
                    placeholder="0912345678"
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Email"
              name="email"
              normalize={(value: string) =>
                typeof value === "string" ? value.trim() : value
              }
              rules={[
                { required: true, message: "Vui lòng nhập email." },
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
                placeholder="partner@stayhub.vn"
              />
            </Form.Item>

            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Mật khẩu"
                  name="password"
                  validateFirst
                  rules={[
                    { required: true, message: "Vui lòng nhập mật khẩu." },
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
                    placeholder="Tối thiểu 6 ký tự, chữ & số"
                    autoComplete="new-password"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12}>
                <Form.Item
                  label="Xác nhận mật khẩu"
                  name="confirmPassword"
                  dependencies={["password"]}
                  rules={[
                    {
                      required: true,
                      message: "Vui lòng xác nhận mật khẩu.",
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
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password"
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Tên cơ sở kinh doanh"
              name="businessName"
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: "Vui lòng nhập tên cơ sở kinh doanh.",
                },
                {
                  max: BUSINESS_NAME_MAX_LENGTH,
                  message: `Tên cơ sở tối đa ${BUSINESS_NAME_MAX_LENGTH} ký tự.`,
                },
              ]}
            >
              <Input
                prefix={<BankOutlined />}
                maxLength={BUSINESS_NAME_MAX_LENGTH}
                placeholder="StayHub Homestay Hà Nội"
              />
            </Form.Item>

            <Form.Item
              label="Địa chỉ cơ sở kinh doanh"
              name="businessAddress"
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: "Vui lòng nhập địa chỉ cơ sở kinh doanh.",
                },
                {
                  max: BUSINESS_ADDRESS_MAX_LENGTH,
                  message: `Địa chỉ tối đa ${BUSINESS_ADDRESS_MAX_LENGTH} ký tự.`,
                },
              ]}
            >
              <Input
                prefix={<EnvironmentOutlined />}
                maxLength={BUSINESS_ADDRESS_MAX_LENGTH}
                placeholder="12 Phố Huế, Hai Bà Trưng, Hà Nội"
              />
            </Form.Item>

            <Form.Item
              label="Liên kết tài liệu định danh (tùy chọn)"
              name="identityDocUrl"
              normalize={(value: string) =>
                typeof value === "string" ? value.trim() : value
              }
              rules={[
                {
                  type: "url",
                  message:
                    "Liên kết tài liệu định danh không đúng định dạng URL.",
                },
                {
                  max: IDENTITY_DOC_URL_MAX_LENGTH,
                  message: `URL tối đa ${IDENTITY_DOC_URL_MAX_LENGTH} ký tự.`,
                },
              ]}
            >
              <Input
                prefix={<LinkOutlined />}
                maxLength={IDENTITY_DOC_URL_MAX_LENGTH}
                placeholder="https://cdn.example.com/giay-phep.pdf"
              />
            </Form.Item>

            <Form.Item
              label="Mô tả ngắn về cơ sở (tùy chọn)"
              name="description"
              rules={[
                {
                  max: DESCRIPTION_MAX_LENGTH,
                  message: `Mô tả tối đa ${DESCRIPTION_MAX_LENGTH} ký tự.`,
                },
              ]}
            >
              <Input.TextArea
                rows={3}
                maxLength={DESCRIPTION_MAX_LENGTH}
                placeholder="Giới thiệu chuỗi phòng / căn hộ của bạn"
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              loading={isSubmitting}
            >
              Tiếp tục xác thực Email OTP
            </Button>

            <div className="owner-register-page__footer-link">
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
            onFinish={(values) => void handleCompleteRegistration(values)}
          >
            <Typography.Paragraph type="secondary">
              Nhập mã OTP 6 chữ số (hiệu lực 5 phút) đã gửi tới{" "}
              <strong>{draftValues?.email}</strong> để xác minh đăng ký Chủ cơ sở.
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

            <div className="owner-register-page__actions">
              <Button
                onClick={() => {
                  setErrorMsg("");
                  if (draftValues) {
                    form.setFieldsValue(draftValues);
                  }
                  setStep(0);
                }}
              >
                Quay lại chỉnh sửa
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
                Hoàn tất đăng ký
              </Button>
            </div>
          </Form>
        )}

        {step === 2 && (
          <Result
            status="success"
            title="Hồ sơ đăng ký Chủ cơ sở đã được gửi"
            subTitle={`Mã hồ sơ #${applicationId ?? ""} đang ở trạng thái chờ Quản trị viên phê duyệt. Bạn sẽ nhận được thông báo khi hồ sơ được duyệt.`}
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
