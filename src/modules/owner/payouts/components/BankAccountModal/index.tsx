import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Form, Input, Modal, Select } from "antd";
import { useBanks } from "@shared/services";
import { extractApiError, isOutcomeUnknown } from "@shared/utils";
import {
  bankAccountKey,
  ownerPayoutsApi,
  ownerPayoutsKey,
  type BankAccount,
  type BankAccountInput,
} from "../../api";

interface BankAccountModalProps {
  current: BankAccount | null;
  onClose: () => void;
}

export function BankAccountModal({ current, onClose }: BankAccountModalProps) {
  const { message, modal } = App.useApp();
  const queryClient = useQueryClient();
  const banks = useBanks();
  const [form] = Form.useForm<BankAccountInput>();

  const save = useMutation({
    mutationFn: ownerPayoutsApi.setBankAccount,
    networkMode: "always",
    // The input holds the password, so nothing of it may stay in the cache.
    gcTime: 0,
  });

  const submit = async () => {
    const values = await form.validateFields().catch(() => null);
    if (!values) return;
    try {
      const { processingPayouts, ...account } = await save.mutateAsync({
        bankBin: values.bankBin,
        accountNumber: values.accountNumber.replace(/\s/g, ""),
        accountHolder: values.accountHolder.trim().toUpperCase(),
        currentPassword: values.currentPassword,
      });
      queryClient.setQueryData(bankAccountKey, account);
      message.success("Đã lưu tài khoản nhận tiền.");
      if (processingPayouts > 0) {
        modal.info({
          title: `${processingPayouts} khoản vẫn đi theo tài khoản cũ`,
          content:
            "Các khoản này đã bắt đầu chuyển trước khi bạn đổi tài khoản. Các khoản sau sẽ về tài khoản mới.",
          okText: "Đã hiểu",
          centered: true,
        });
      }
      onClose();
    } catch (error) {
      message.error(
        isOutcomeUnknown(error)
          ? "Chưa rõ tài khoản đã được lưu hay chưa. Đang tải lại."
          : extractApiError(error, "Không lưu được tài khoản nhận tiền."),
      );
      form.resetFields(["currentPassword"]);
    } finally {
      save.reset();
      void queryClient.invalidateQueries({ queryKey: ownerPayoutsKey });
    }
  };

  return (
    <Modal
      open
      centered
      width={480}
      title={current ? "Đổi tài khoản nhận tiền" : "Khai tài khoản nhận tiền"}
      closable={!save.isPending}
      keyboard={!save.isPending}
      mask={{ closable: false }}
      onCancel={onClose}
      footer={
        <>
          <Button disabled={save.isPending} onClick={onClose}>
            Đóng
          </Button>
          <Button type="primary" loading={save.isPending} onClick={() => void submit()}>
            Lưu tài khoản
          </Button>
        </>
      }
    >
      <Form
        form={form}
        layout="vertical"
        disabled={save.isPending}
        style={{ marginTop: 12 }}
        initialValues={{
          bankBin: current?.bankBin,
          accountHolder: current?.accountHolder,
        }}
      >
        {banks.isError && (
          <Alert
            type="error"
            showIcon
            style={{ marginBottom: 12 }}
            title={extractApiError(banks.error, "Không tải được danh sách ngân hàng.")}
            action={
              <Button size="small" onClick={() => void banks.refetch()}>
                Thử lại
              </Button>
            }
          />
        )}
        <Form.Item
          name="bankBin"
          label="Ngân hàng"
          rules={[{ required: true, message: "Vui lòng chọn ngân hàng." }]}
        >
          <Select
            showSearch={{ optionFilterProp: "label" }}
            placeholder="Chọn ngân hàng"
            loading={banks.isLoading}
            options={
              banks.data?.map(({ bin, name }) => ({ value: bin, label: name })) ??
              // Until the list arrives, a code would be shown without it.
              (current ? [{ value: current.bankBin, label: current.bankName }] : [])
            }
          />
        </Form.Item>
        <Form.Item
          name="accountNumber"
          label="Số tài khoản"
          extra={current ? `Đang dùng ${current.accountNumberMasked}` : undefined}
          rules={[
            {
              required: true,
              transform: (value?: string) => value?.replace(/\s/g, ""),
              pattern: /^[0-9A-Za-z]{6,19}$/,
              message: "Số tài khoản gồm 6–19 chữ số hoặc chữ cái.",
            },
          ]}
        >
          <Input className="tabular-nums" autoComplete="off" />
        </Form.Item>
        <Form.Item
          name="accountHolder"
          label="Tên chủ tài khoản"
          extra="Viết đúng như trên tài khoản ngân hàng, không dấu."
          rules={[
            {
              required: true,
              whitespace: true,
              message: "Vui lòng nhập tên chủ tài khoản.",
            },
          ]}
        >
          <Input
            maxLength={100}
            autoComplete="off"
            style={{ textTransform: "uppercase" }}
          />
        </Form.Item>
        <Form.Item
          name="currentPassword"
          label="Mật khẩu hiện tại"
          rules={[{ required: true, message: "Vui lòng nhập mật khẩu hiện tại." }]}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
