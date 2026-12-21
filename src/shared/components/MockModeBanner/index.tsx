import { useState } from "react";
import { App as AntdApp, Button, Space, Tag, Tooltip } from "antd";
import {
  BellOutlined,
  CloseOutlined,
  ExperimentOutlined,
  ReloadOutlined,
  SafetyOutlined,
  ShopOutlined,
} from "@ant-design/icons";
import {
  pushCmsMockNotification,
  resetCmsMockState,
  switchCmsMockRole,
} from "@shared/services/mock/cmsMockAdapter";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";

export function MockModeBanner() {
  const { message } = AntdApp.useApp();
  const [collapsed, setCollapsed] = useState(false);

  if (!isMockModeEnabled()) {
    return null;
  }

  if (collapsed) {
    return (
      <div style={{ position: "fixed", bottom: 16, right: 16, zIndex: 1200 }}>
        <Tooltip title="Mở thanh Mock Mode">
          <Button
            type="primary"
            icon={<ExperimentOutlined />}
            onClick={() => setCollapsed(false)}
          >
            Mock Mode
          </Button>
        </Tooltip>
      </div>
    );
  }

  const handleSwitch = (role: "admin" | "owner") => {
    const user = switchCmsMockRole(role);
    message.success(`Đã chuyển sang vai trò ${role.toUpperCase()}: ${user.fullName}`);
    window.location.href = `/${role}/dashboard`;
  };

  return (
    <div
      data-testid="cms-mock-banner"
      style={{
        background: "var(--cms-surface)",
        color: "var(--cms-text)",
        padding: "6px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
        fontSize: 13,
        borderBottom: "1px solid var(--cms-border)",
      }}
    >
      <Space size={8} wrap>
        <Tag
          icon={<ExperimentOutlined />}
          color="warning"
          style={{ margin: 0, fontWeight: 600 }}
        >
          CMS MOCK MODE
        </Tag>
        <span style={{ color: "var(--cms-text-secondary)" }}>
          Đang chạy dữ liệu mẫu offline (<code>VITE_USE_MOCK=true</code>, OTP demo:{" "}
          <strong style={{ color: "var(--cms-text)" }}>123456</strong>).
        </span>
      </Space>

      <Space size={6} wrap>
        <Button
          size="small"
          type="primary"
          icon={<SafetyOutlined />}
          onClick={() => handleSwitch("admin")}
        >
          Admin Demo
        </Button>
        <Button
          size="small"
          icon={<ShopOutlined />}
          onClick={() => handleSwitch("owner")}
          style={{
            borderColor: "var(--cms-info)",
            color: "var(--cms-info)",
          }}
        >
          Owner Demo
        </Button>
        <Button
          size="small"
          icon={<BellOutlined />}
          onClick={() => {
            pushCmsMockNotification();
            message.info("Đã đẩy thông báo mẫu (Mock SSE).");
          }}
        >
          Bắn thông báo
        </Button>
        <Button
          size="small"
          icon={<ReloadOutlined />}
          onClick={() => {
            resetCmsMockState();
            message.success("Đã khôi phục dữ liệu mẫu CMS.");
            window.location.reload();
          }}
        >
          Reset data
        </Button>
        <Button
          size="small"
          type="text"
          icon={<CloseOutlined style={{ color: "var(--cms-text-secondary)" }} />}
          onClick={() => setCollapsed(true)}
          aria-label="Thu gọn thanh Mock Mode"
        />
      </Space>
    </div>
  );
}
