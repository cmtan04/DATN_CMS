import { Button, Result } from "antd";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks";
import "./styles.scss";

export function UnauthorizedPage() {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const handleRelogin = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div className="unauthorized-page">
      <Result
        status="403"
        title="Không có quyền truy cập"
        subTitle="Tài khoản hiện tại không được phép truy cập khu vực này."
        extra={
          <Button type="primary" onClick={() => void handleRelogin()}>
            Đăng nhập lại
          </Button>
        }
      />
    </div>
  );
}
