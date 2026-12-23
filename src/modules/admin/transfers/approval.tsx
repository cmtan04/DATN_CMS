import { Alert, Descriptions, Space, Typography, type ModalFuncProps } from "antd";
import { formatCurrency } from "@shared/utils";

const { Text } = Typography;

interface ApprovalTarget {
  amount: number;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export const SENT_AT_ONCE = "Tiền được gửi ngay sau khi duyệt và không thu hồi được.";
export const APPROVED = "Đã duyệt, đang chuyển tiền.";

/** Asks before sending money; shows what was on screen when it was opened. */
export const approvalConfirm = (
  { amount, bankName, accountNumber, accountHolder }: ApprovalTarget,
  onOk: () => void,
): ModalFuncProps => ({
  title: "Duyệt chuyển tự động?",
  width: 480,
  centered: true,
  okText: "Duyệt và chuyển tiền",
  cancelText: "Kiểm tra lại",
  content: (
    <Space orientation="vertical" size={12} style={{ width: "100%" }}>
      <Descriptions
        column={1}
        size="small"
        className="tabular-nums"
        items={[
          {
            key: "amount",
            label: "Số tiền",
            children: <Text strong>{formatCurrency(amount)}</Text>,
          },
          { key: "bank", label: "Ngân hàng", children: bankName },
          { key: "account", label: "Số tài khoản", children: accountNumber },
          { key: "holder", label: "Chủ tài khoản", children: accountHolder },
        ]}
      />
      <Alert type="warning" showIcon title={SENT_AT_ONCE} />
    </Space>
  ),
  onOk: () => onOk(),
});

export const UNKNOWN_NOTICE =
  "Thao tác trước chưa rõ kết quả, hệ thống có thể vẫn đang xử lý. Không chuyển tiền ngoài hệ thống; xem lịch sử chuyển trước khi thao tác tiếp.";
