import { useState } from "react";
import { Alert, Button, Card } from "antd";
import { Navigate } from "react-router-dom";
import { PageHeader } from "@shared/components";
import type { CmsSection } from "@shared/types";
import { useAuth } from "@modules/auth/hooks";
import { getUserHostId, getUserRoleName } from "@modules/auth/utils/role";
import { CreateLocationModal } from "../../components/CreateLocationModal";
import { RecordsTable } from "../../components/RecordsTable";
import { RecordsToolbar } from "../../components/RecordsToolbar";
import { useRecordsManagement } from "../../hooks";
import "./styles.scss";

interface ManagementPageProps {
  section: CmsSection;
}

export function ManagementPage({ section: routeSection }: ManagementPageProps) {
  const [isCreateLocationOpen, setIsCreateLocationOpen] = useState(false);
  const { user } = useAuth();
  const role = getUserRoleName(user?.userRole) ?? "host";
  const hostId = getUserHostId(user);
  const {
    section,
    meta,
    status,
    setSearch,
    setStatus,
    isAllowedSection,
    recordsQuery,
    updateStatus,
  } = useRecordsManagement({
    section: routeSection,
    role,
    hostId,
  });

  if (!section || !meta) {
    return <Navigate to="../dashboard" replace />;
  }

  if (!isAllowedSection) {
    return <Navigate to="/unauthorized" replace />;
  }

  const canCreateLocation = section === "locations" && role === "host";

  return (
    <>
      <PageHeader
        title={meta.title}
        description={meta.description}
        extra={
          meta.primaryAction && canCreateLocation ? (
            <Button
              type="primary"
              onClick={() => setIsCreateLocationOpen(true)}
            >
              {meta.primaryAction}
            </Button>
          ) : meta.primaryAction ? (
            <Button type="primary" disabled>
              {meta.primaryAction}
            </Button>
          ) : undefined
        }
      />
      <Card className="management-card">
        <RecordsToolbar
          status={status}
          statusOptions={meta.statusOptions}
          onSearchChange={setSearch}
          onStatusChange={setStatus}
        />
        {recordsQuery.isError ? (
          <Alert
            type="error"
            message="Không tìm thấy danh sách dữ liệu."
            showIcon
          />
        ) : (
          <RecordsTable
            meta={meta}
            records={recordsQuery.data ?? []}
            isLoading={recordsQuery.isLoading}
            updatingId={
              updateStatus.isPending
                ? updateStatus.variables?.recordId
                : undefined
            }
            onStatusChange={(recordId, nextStatus) =>
              updateStatus.mutate({ recordId, status: nextStatus })
            }
          />
        )}
      </Card>
      {canCreateLocation ? (
        <CreateLocationModal
          open={isCreateLocationOpen}
          onClose={() => setIsCreateLocationOpen(false)}
        />
      ) : null}
    </>
  );
}
