import { Alert, Button, Form, Space, Typography } from "antd";
import { useEffect, useRef, useState } from "react";
import { LockNotice } from "@shared/components/LockNotice";
import type { UnlockRequest } from "@shared/types";
import { extractApiError, isOutcomeUnknown } from "@shared/utils";
import { authApi } from "../../api/auth.api";
import type { AccountLock, LoginRequest } from "../../types";

interface BlockedAccountProps {
  credentials: LoginRequest;
  lock: AccountLock;
  /** Signing in again, which is the only way to learn the present state. */
  isChecking: boolean;
  onAsk: () => void;
  onAsked: (request: UnlockRequest) => void;
  onCheck: () => void;
  onLeave: () => void;
}

/** Why the account is locked, and the way to ask for unlocking it. */
export function BlockedAccount({
  credentials,
  lock,
  isChecking,
  onAsk,
  onAsked,
  onCheck,
  onLeave,
}: BlockedAccountProps) {
  const [form] = Form.useForm<{ message: string }>();
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const isSent = useRef(false);
  const section = useRef<HTMLElement>(null);

  // It took the place of the form that had the focus.
  useEffect(() => section.current?.focus(), []);

  // Not a mutation: its cache would hold the password after leaving the page.
  const ask = async (message: string) => {
    if (isSent.current) return;
    isSent.current = true;
    setIsSending(true);
    setError("");
    onAsk();
    try {
      const { email, password } = credentials;
      onAsked(await authApi.askUnlock({ email, password, message }));
      form.resetFields();
    } catch (failure) {
      setError(
        isOutcomeUnknown(failure)
          ? "Chưa rõ kết quả. Hãy bấm Kiểm tra lại trước khi gửi lại."
          : extractApiError(failure, "Không gửi được yêu cầu."),
      );
    } finally {
      isSent.current = false;
      setIsSending(false);
    }
  };

  const isBusy = isSending || isChecking;

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label="Tài khoản bị khóa"
      className="login-page__blocked"
    >
      <Typography.Paragraph type="secondary">{credentials.email}</Typography.Paragraph>
      <LockNotice
        subject="Tài khoản"
        reason={lock.reason}
        lockedAt={lock.lockedAt}
        request={lock.unlockRequest}
        form={form}
        isSending={isSending}
        isDisabled={isChecking}
        notice={error && <Alert type="error" showIcon title={error} />}
        onAsk={(message) => void ask(message)}
      />
      <Typography.Paragraph type="secondary">
        Kết quả được gửi qua email và hiện ở đây khi bạn đăng nhập lại.
      </Typography.Paragraph>
      <Space wrap>
        <Button
          loading={isChecking}
          disabled={isBusy}
          onClick={() => {
            setError("");
            onCheck();
          }}
        >
          Kiểm tra lại
        </Button>
        <Button type="link" disabled={isBusy} onClick={onLeave}>
          Dùng tài khoản khác
        </Button>
      </Space>
    </section>
  );
}
