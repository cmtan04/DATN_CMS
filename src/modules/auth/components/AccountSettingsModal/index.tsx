import {
  CameraOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  App as AntdApp,
  Avatar,
  Button,
  Form,
  Input,
  Modal,
  Space,
  Tabs,
  Typography,
} from "antd";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { uploadImageWithSignature } from "@shared/services";
import { authApi } from "../../api/auth.api";
import { getAuthErrorMessage } from "../../api/auth.errors";
import {
  FULL_NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_REGEX,
  PASSWORD_RULE_MESSAGE,
  PHONE_MAX_LENGTH,
  PHONE_REGEX,
  PHONE_RULE_MESSAGE,
} from "../../constants/validation";
import { useAuth } from "../../hooks";
import type { ChangePasswordRequest, UpdateProfileRequest } from "../../types";
import "./styles.scss";

interface AccountSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

interface ProfileFormValues {
  email: string;
  fullName: string;
  phoneNumber: string;
}

interface PasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export function AccountSettingsModal({
  open,
  onClose,
}: AccountSettingsModalProps) {
  const { user, setUser } = useAuth();
  const queryClient = useQueryClient();
  const { message } = AntdApp.useApp();

  const [profileForm] = Form.useForm<ProfileFormValues>();
  const [passwordForm] = Form.useForm<PasswordFormValues>();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState("profile");
  const [pendingAvatarUrl, setPendingAvatarUrl] = useState<string | undefined>(
    undefined,
  );
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const avatarUrl =
    pendingAvatarUrl ?? user?.profile?.avatarUrl ?? user?.avatarUrl;

  useEffect(() => {
    if (!open || !user) {
      return;
    }

    profileForm.setFieldsValue({
      email: user.email,
      fullName: user.profile?.fullName ?? user.fullName ?? "",
      phoneNumber: user.profile?.phoneNumber ?? user.phoneNumber ?? "",
    });
  }, [open, profileForm, user]);

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setProfileError("");
    setIsUploadingAvatar(true);

    try {
      const uploadedUrl = await uploadImageWithSignature(file, "general");
      setPendingAvatarUrl(uploadedUrl);
      message.success("Tải ảnh đại diện thành công. Nhấn Lưu thay đổi để cập nhật.");
    } catch (error) {
      setProfileError(getAuthErrorMessage(error));
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (values: ProfileFormValues) => {
    if (!user) {
      return;
    }

    setProfileError("");

    const initialFullName = (user.profile?.fullName ?? user.fullName ?? "").trim();
    const initialPhone = (
      user.profile?.phoneNumber ??
      user.phoneNumber ??
      ""
    ).trim();
    const initialAvatar = user.profile?.avatarUrl ?? user.avatarUrl;

    const nextFullName = values.fullName.trim();
    const nextPhone = values.phoneNumber.trim();

    const payload: UpdateProfileRequest = {};
    if (nextFullName !== initialFullName) {
      payload.fullName = nextFullName;
    }
    if (nextPhone !== initialPhone) {
      payload.phoneNumber = nextPhone;
    }
    if (avatarUrl && avatarUrl !== initialAvatar) {
      payload.avatarUrl = avatarUrl;
    }

    if (Object.keys(payload).length === 0) {
      message.warning("Không có thông tin nào thay đổi.");
      return;
    }

    setIsSavingProfile(true);
    try {
      const updatedUser = await authApi.updateProfile(payload);
      setUser(updatedUser);
      setPendingAvatarUrl(undefined);
      queryClient.setQueryData(["auth", "current-user"], updatedUser);
      message.success("Cập nhật hồ sơ cá nhân thành công.");
    } catch (error) {
      setProfileError(getAuthErrorMessage(error));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (values: PasswordFormValues) => {
    setPasswordError("");
    setIsChangingPassword(true);

    const payload: ChangePasswordRequest = {
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
      confirmPassword: values.confirmPassword,
    };

    try {
      await authApi.changePassword(payload);
      message.success("Đổi mật khẩu thành công.");
      passwordForm.resetFields();
    } catch (error) {
      setPasswordError(getAuthErrorMessage(error));
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleCancel = () => {
    setActiveTab("profile");
    setPendingAvatarUrl(undefined);
    setProfileError("");
    setPasswordError("");
    passwordForm.resetFields();
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Tài khoản cá nhân"
      onCancel={handleCancel}
      footer={null}
      destroyOnHidden
      width={520}
      className="account-settings-modal"
    >
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: "profile",
            label: "Hồ sơ cá nhân",
            children: (
              <div className="account-settings-modal__section">
                <div className="account-settings-modal__avatar-row">
                  <Avatar
                    size={72}
                    src={avatarUrl}
                    icon={<UserOutlined />}
                    className="account-settings-modal__avatar"
                  />
                  <Space orientation="vertical" size={4}>
                    <input
                      ref={fileInputRef}
                      data-testid="avatar-file-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="account-settings-modal__file-input"
                      onChange={(e) => void handleAvatarChange(e)}
                    />
                    <Button
                      icon={<CameraOutlined />}
                      loading={isUploadingAvatar}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Chọn ảnh đại diện
                    </Button>
                    <Typography.Text type="secondary">
                      Hỗ trợ JPEG, PNG, WebP (tối đa 10 MB)
                    </Typography.Text>
                  </Space>
                </div>

                {profileError && (
                  <Alert
                    title={profileError}
                    type="error"
                    showIcon
                    closable
                    onClose={() => setProfileError("")}
                    style={{ marginBottom: 16 }}
                  />
                )}

                <Form
                  form={profileForm}
                  layout="vertical"
                  onFinish={(values) => void handleSaveProfile(values)}
                  requiredMark={false}
                >
                  <Form.Item label="Email" name="email">
                    <Input prefix={<MailOutlined />} disabled />
                  </Form.Item>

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
                      placeholder="Nhập họ và tên"
                    />
                  </Form.Item>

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
                      {
                        pattern: PHONE_REGEX,
                        message: PHONE_RULE_MESSAGE,
                      },
                    ]}
                  >
                    <Input
                      prefix={<PhoneOutlined />}
                      maxLength={PHONE_MAX_LENGTH}
                      placeholder="0912345678 hoặc +84912345678"
                    />
                  </Form.Item>

                  <div className="account-settings-modal__actions">
                    <Button onClick={handleCancel}>Đóng</Button>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={isSavingProfile}
                      disabled={isUploadingAvatar}
                    >
                      Lưu thay đổi
                    </Button>
                  </div>
                </Form>
              </div>
            ),
          },
          {
            key: "password",
            label: "Đổi mật khẩu",
            children: (
              <div className="account-settings-modal__section">
                {passwordError && (
                  <Alert
                    title={passwordError}
                    type="error"
                    showIcon
                    closable
                    onClose={() => setPasswordError("")}
                    style={{ marginBottom: 16 }}
                  />
                )}

                <Form
                  form={passwordForm}
                  layout="vertical"
                  onFinish={(values) => void handleChangePassword(values)}
                  requiredMark={false}
                >
                  <Form.Item
                    label="Mật khẩu hiện tại"
                    name="currentPassword"
                    rules={[
                      {
                        required: true,
                        message: "Vui lòng nhập mật khẩu hiện tại.",
                      },
                    ]}
                  >
                    <Input.Password
                      prefix={<LockOutlined />}
                      placeholder="Nhập mật khẩu hiện tại"
                      autoComplete="current-password"
                    />
                  </Form.Item>

                  <Form.Item
                    label="Mật khẩu mới"
                    name="newPassword"
                    validateFirst
                    rules={[
                      {
                        required: true,
                        message: "Vui lòng nhập mật khẩu mới.",
                      },
                      {
                        min: PASSWORD_MIN_LENGTH,
                        message: PASSWORD_RULE_MESSAGE,
                      },
                      {
                        max: PASSWORD_MAX_LENGTH,
                        message: `Mật khẩu tối đa ${PASSWORD_MAX_LENGTH} ký tự.`,
                      },
                      {
                        pattern: PASSWORD_REGEX,
                        message: PASSWORD_RULE_MESSAGE,
                      },
                    ]}
                  >
                    <Input.Password
                      prefix={<LockOutlined />}
                      placeholder="Tối thiểu 6 ký tự, gồm chữ và số"
                      autoComplete="new-password"
                    />
                  </Form.Item>

                  <Form.Item
                    label="Xác nhận mật khẩu mới"
                    name="confirmPassword"
                    dependencies={["newPassword"]}
                    rules={[
                      {
                        required: true,
                        message: "Vui lòng xác nhận mật khẩu mới.",
                      },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (
                            !value ||
                            getFieldValue("newPassword") === value
                          ) {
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
                      autoComplete="new-password"
                    />
                  </Form.Item>

                  <div className="account-settings-modal__actions">
                    <Button onClick={handleCancel}>Đóng</Button>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={isChangingPassword}
                    >
                      Cập nhật mật khẩu
                    </Button>
                  </div>
                </Form>
              </div>
            ),
          },
        ]}
      />
    </Modal>
  );
}
