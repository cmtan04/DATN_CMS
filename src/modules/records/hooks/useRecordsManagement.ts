import { useMemo, useState } from "react";
import type {
  ListRecordsParams,
  RecordStatus,
  UserRole,
} from "@shared/types";
import { isRouteKeyAllowedForRole } from "@modules/auth/utils/role";
import { getSectionMeta, isCmsSection } from "../constants/sections";
import { useCmsRecords, useUpdateRecordStatus } from "./useRecordsQueries";

interface UseRecordsManagementParams {
  section?: string;
  role: UserRole;
  hostId?: string;
}

export const useRecordsManagement = ({
  section,
  role,
  hostId,
}: UseRecordsManagementParams) => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<RecordStatus | undefined>();
  const cmsSection = isCmsSection(section) ? section : undefined;
  const meta = cmsSection ? getSectionMeta(cmsSection) : undefined;
  const isAllowedSection = cmsSection
    ? isRouteKeyAllowedForRole(role, cmsSection)
    : false;

  const queryParams = useMemo<ListRecordsParams>(
    () => ({
      section: cmsSection ?? "locations",
      role,
      hostId,
      search,
      status,
    }),
    [cmsSection, hostId, role, search, status],
  );

  const recordsQuery = useCmsRecords(
    queryParams,
    Boolean(cmsSection && meta && isAllowedSection),
  );
  const updateStatus = useUpdateRecordStatus(cmsSection ?? "locations");

  return {
    section: cmsSection,
    meta,
    search,
    status,
    setSearch,
    setStatus,
    isAllowedSection,
    recordsQuery,
    updateStatus,
  };
};
