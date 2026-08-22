import { cmsMockService } from '@shared/services'
import type { CmsRecord, CmsSection, ListRecordsParams, RecordStatus } from '@shared/types'

export const recordsApi = {
  async listRecords(params: ListRecordsParams): Promise<CmsRecord[]> {
    return cmsMockService.listRecords(params)
  },

  async updateRecordStatus(
    section: CmsSection,
    recordId: string,
    status: RecordStatus,
  ): Promise<CmsRecord> {
    return cmsMockService.updateRecordStatus(section, recordId, status)
  },
}
