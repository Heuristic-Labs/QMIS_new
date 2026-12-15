/**
 * Public Relations Officer (PRO) & Government Licensing Domain Service
 * Prefers campus ops collections when signed in; falls back to legacy mock
 * apiClient / mockAdapter (including INITIAL_* seeds for handovers & daily
 * updates) when ops is offline.
 *
 * Ops mapping:
 *   pro-correspondence      → correspondence CRUD
 *   pro-affiliations        → affiliations CRUD
 *   pro-permits             → permits CRUD / renewPermit
 *   pro-inspections         → inspections CRUD
 *   pro-erp-handovers       → ERP handover CRUD (empty until created when ops online)
 *   pro-daily-work-updates  → daily work update CRUD (empty until created when ops online)
 *   pro-challans            → reserved (UI currently uses localStorage; not exposed here)
 *
 * Aggregations: getComplianceCalendar / getComplianceStats
 */

import { apiClient } from '../api/apiClient.js'
import { mockAdapter } from '../api/mockAdapter.js'
import { generateUniqueId, validateRequired } from '../models/index.js'
import { createSuccessResponse, createErrorResponse } from '../api/responseEnvelope.js'
import {
  opsOnline,
  opsGetAll,
  opsGetById,
  opsUpsertItem,
  opsCreate,
  opsDelete,
  filterParams,
} from '../opsCollectionCrud.js'

const CORRESPONDENCE = 'pro-correspondence'
const AFFILIATIONS = 'pro-affiliations'
const PERMITS = 'pro-permits'
const INSPECTIONS = 'pro-inspections'
const HANDOVERS = 'pro-erp-handovers'
const DAILY_UPDATES = 'pro-daily-work-updates'

const INITIAL_ERP_HANDOVERS_SEED = [
  {
    id: 'HANDOVER-2026-001',
    batchId: 'ERP-BATCH-2026-01',
    date: '2026-03-10',
    dataCategory: 'Affiliation & Sanctioned Sections',
    description:
      'CBSE Senior Secondary Affiliation Extension grant letter & approved section intake numbers for 2026-27.',
    handoverBy: 'R. Srinivasan (Senior PRO)',
    receivedBy: 'S. Sundaresan (ERP Technical Lead)',
    recordCount: 14,
    status: 'Imported',
    attachment: {
      fileName: 'CBSE_Affiliation_Extension_2026.pdf',
      fileSize: '2.4 MB',
      uploadedAt: '2026-03-10T10:30:00Z',
    },
    remarks: 'Imported into Master Academic Configuration tables. Grade 11/12 section limits updated.',
  },
  {
    id: 'HANDOVER-2026-002',
    batchId: 'ERP-BATCH-2026-02',
    date: '2026-03-12',
    dataCategory: 'Statutory Licensing & Fire NOC',
    description:
      'Revised Building Safety & Fire NOC certificate numbers with validity periods for Transport and Facilities modules.',
    handoverBy: 'P. Meenakshi (PRO Officer)',
    receivedBy: 'A. Karthik (Senior ERP Analyst)',
    recordCount: 6,
    status: 'In Review',
    attachment: {
      fileName: 'Fire_NOC_Renewal_Approval_2026.pdf',
      fileSize: '1.8 MB',
      uploadedAt: '2026-03-12T14:15:00Z',
    },
    remarks: 'Awaiting schema field mapping for expiry alerts.',
  },
  {
    id: 'HANDOVER-2026-003',
    batchId: 'ERP-BATCH-2026-03',
    date: '2026-03-14',
    dataCategory: 'Government Approved Fee Structure',
    description:
      'State Fee Determination Committee approved tuition & developmental fee caps for 2026-2027.',
    handoverBy: 'R. Srinivasan (Senior PRO)',
    receivedBy: 'S. Sundaresan (ERP Technical Lead)',
    recordCount: 32,
    status: 'Submitted',
    attachment: {
      fileName: 'Fee_Determination_Order_2026-27.pdf',
      fileSize: '3.1 MB',
      uploadedAt: '2026-03-14T09:45:00Z',
    },
    remarks: 'Queued for import into Fee Management Heads module.',
  },
]

const INITIAL_DAILY_UPDATES_SEED = [
  {
    id: 'DWU-2026-001',
    date: '2026-03-12',
    officerId: 'PRO-EMP-01',
    officerName: 'R. Srinivasan (Senior PRO)',
    authoritiesVisited: ['District Educational Office (DEO)', 'Directorate of School Education (DSE)'],
    licensingMatter: 'CBSE Higher Secondary Recognition Renewal Inspection Schedule',
    meetingSummary:
      'Met CEO Dr. M. Krishnan regarding composite recognition renewal file. Inspection panel scheduled for March 28.',
    documentsHandled: 'Submitted Land Ownership Patta, DTCP blueprint copy, and staff qualification muster.',
    nextFollowUpDate: '2026-03-24',
    status: 'Pending Follow-up',
    remarks: 'CEO advised physical lab preparedness inspection prior to panel visit.',
  },
  {
    id: 'DWU-2026-002',
    date: '2026-03-11',
    officerId: 'PRO-EMP-02',
    officerName: 'P. Meenakshi (PRO Officer)',
    authoritiesVisited: ['Tamil Nadu Fire & Rescue Services', 'Municipal Corporation'],
    licensingMatter: 'Annual Fire Safety Certificate Renewal & High-Rise Clearance',
    meetingSummary:
      'Conducted joint site walkthrough with Divisional Fire Officer. Verified 12 hose reels and 2 dedicated sump pumps.',
    documentsHandled:
      'Received satisfactory inspection report copy; NOC certificate issuance scheduled for Friday.',
    nextFollowUpDate: '2026-03-15',
    status: 'Completed',
    remarks: 'All 4 campus blocks certified compliant under NBC Part IV.',
  },
  {
    id: 'DWU-2026-003',
    date: '2026-03-09',
    officerId: 'PRO-EMP-01',
    officerName: 'R. Srinivasan (Senior PRO)',
    authoritiesVisited: ['Regional Transport Office (RTO)'],
    licensingMatter: 'School Bus Fitness Certificate (FC) & Speed Governor Endorsements',
    meetingSummary:
      'Met Motor Vehicle Inspector regarding 8 school buses due for annual fitness inspection.',
    documentsHandled: 'Submitted chassis telemetry reports, emergency exit photos, and GPS certificates.',
    nextFollowUpDate: '2026-03-18',
    status: 'In Progress',
    remarks: 'Buses 1 to 4 passed. Buses 5 to 8 slotted for physical brake testing on 18th.',
  },
]

const VALID_HANDOVER_STATUSES = [
  'Submitted',
  'In Review',
  'Imported',
  'Verified',
  'Returned for Revision',
]

/** Seed mockAdapter stores only when ops is offline. */
const ensureProStores = () => {
  if (opsOnline()) return
  if (mockAdapter && mockAdapter.stores) {
    if (!mockAdapter.stores['pro_erp_handovers'] || mockAdapter.stores['pro_erp_handovers'].length === 0) {
      mockAdapter.stores['pro_erp_handovers'] = mockAdapter.loadStore(
        'pro_erp_handovers',
        INITIAL_ERP_HANDOVERS_SEED,
      )
    }
    if (!mockAdapter.stores['pro_daily_updates'] || mockAdapter.stores['pro_daily_updates'].length === 0) {
      mockAdapter.stores['pro_daily_updates'] = mockAdapter.loadStore(
        'pro_daily_updates',
        INITIAL_DAILY_UPDATES_SEED,
      )
    }
  }
}

async function listCollection(collection, params, mockPath) {
  if (opsOnline()) {
    const res = await opsGetAll(collection)
    if (!res) return apiClient.get(mockPath, { params })
    if (!res.success) return res
    return createSuccessResponse(filterParams(res.data || [], params))
  }
  return apiClient.get(mockPath, { params })
}

function filterHandovers(rows, params = {}) {
  let handovers = rows
  if (params.status && params.status !== 'ALL') {
    handovers = handovers.filter((h) => h.status === params.status)
  }
  if (params.dataCategory && params.dataCategory !== 'ALL') {
    handovers = handovers.filter((h) => h.dataCategory === params.dataCategory)
  }
  if (params.fromDate || params.toDate) {
    handovers = handovers.filter((h) => {
      const itemDate = h.date || ''
      if (params.fromDate && itemDate < params.fromDate) return false
      if (params.toDate && itemDate > params.toDate) return false
      return true
    })
  }
  if (params.search) {
    const q = params.search.toLowerCase().trim()
    handovers = handovers.filter(
      (h) =>
        h.batchId?.toLowerCase().includes(q) ||
        h.description?.toLowerCase().includes(q) ||
        h.dataCategory?.toLowerCase().includes(q) ||
        h.handoverBy?.toLowerCase().includes(q) ||
        h.receivedBy?.toLowerCase().includes(q),
    )
  }
  return handovers
}

function filterDailyUpdates(rows, params = {}) {
  let updates = rows
  if (params.officer && params.officer !== 'ALL') {
    updates = updates.filter(
      (u) => u.officerId === params.officer || String(u.officerName || '').includes(params.officer),
    )
  }
  if (params.authority && params.authority !== 'ALL') {
    updates = updates.filter((u) => {
      if (Array.isArray(u.authoritiesVisited)) {
        return u.authoritiesVisited.some((a) => String(a).includes(params.authority))
      }
      return String(u.authoritiesVisited || '').includes(params.authority)
    })
  }
  if (params.status && params.status !== 'ALL') {
    updates = updates.filter((u) => u.status === params.status)
  }
  if (params.fromDate || params.toDate) {
    updates = updates.filter((u) => {
      const itemDate = u.date || ''
      if (params.fromDate && itemDate < params.fromDate) return false
      if (params.toDate && itemDate > params.toDate) return false
      return true
    })
  }
  if (params.search) {
    const q = params.search.toLowerCase().trim()
    updates = updates.filter(
      (u) =>
        u.officerName?.toLowerCase().includes(q) ||
        u.licensingMatter?.toLowerCase().includes(q) ||
        u.meetingSummary?.toLowerCase().includes(q) ||
        u.documentsHandled?.toLowerCase().includes(q) ||
        (Array.isArray(u.authoritiesVisited)
          ? u.authoritiesVisited.join(' ').toLowerCase().includes(q)
          : String(u.authoritiesVisited || '').toLowerCase().includes(q)),
    )
  }
  return updates
}

function findHandoverLocal(id) {
  const handovers = mockAdapter.stores['pro_erp_handovers'] || []
  return handovers.find((h) => String(h.id) === String(id) || h.batchId === id)
}

function findDailyUpdateLocal(id) {
  const updates = mockAdapter.stores['pro_daily_updates'] || []
  return updates.find((u) => String(u.id) === String(id))
}

export const proService = {
  // ==========================================================================
  // 1. GOVERNMENT CORRESPONDENCE
  // ==========================================================================

  async getCorrespondence(params = {}) {
    return listCollection(CORRESPONDENCE, params, '/api/v1/pro/correspondence')
  },

  async getCorrespondenceById(id) {
    if (opsOnline()) {
      const res = await opsGetById(CORRESPONDENCE, id)
      if (res) return res
    }
    return apiClient.get(`/api/v1/pro/correspondence/${id}`)
  },

  async createCorrespondence(data = {}) {
    const validation = validateRequired(data, [
      'direction',
      'referenceNumber',
      'subject',
      'governmentDepartment',
      'receivedOrDispatchedDate',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const payload = {
      ...data,
      id: data.id || generateUniqueId('CORR'),
      createdAt: data.createdAt || new Date().toISOString(),
    }

    if (opsOnline()) {
      const res = await opsCreate(CORRESPONDENCE, payload, () => payload.id)
      if (res) return res
    }
    return apiClient.post('/api/v1/pro/correspondence', payload)
  },

  async updateCorrespondence(id, data = {}) {
    if (opsOnline()) {
      const existing = await opsGetById(CORRESPONDENCE, id)
      if (existing?.success) {
        return opsUpsertItem(CORRESPONDENCE, {
          ...existing.data,
          ...data,
          id,
          updatedAt: new Date().toISOString(),
        })
      }
      if (existing && !existing.success) return existing
    }
    return apiClient.put(`/api/v1/pro/correspondence/${id}`, data)
  },

  async deleteCorrespondence(id) {
    if (opsOnline()) {
      const res = await opsDelete(CORRESPONDENCE, id)
      if (res) return res
    }
    return apiClient.delete(`/api/v1/pro/correspondence/${id}`)
  },

  // ==========================================================================
  // 2. INSTITUTIONAL AFFILIATIONS & RECOGNITION
  // ==========================================================================

  async getAffiliations(params = {}) {
    return listCollection(AFFILIATIONS, params, '/api/v1/pro/affiliations')
  },

  async getAffiliationById(id) {
    if (opsOnline()) {
      const res = await opsGetById(AFFILIATIONS, id)
      if (res) return res
    }
    return apiClient.get(`/api/v1/pro/affiliations/${id}`)
  },

  async createAffiliation(data = {}) {
    const validation = validateRequired(data, [
      'boardAuthority',
      'affiliationCode',
      'sanctionedGrades',
      'validityStartDate',
      'validityEndDate',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const payload = {
      ...data,
      id: data.id || generateUniqueId('AFF'),
      createdAt: data.createdAt || new Date().toISOString(),
    }

    if (opsOnline()) {
      const res = await opsCreate(AFFILIATIONS, payload, () => payload.id)
      if (res) return res
    }
    return apiClient.post('/api/v1/pro/affiliations', payload)
  },

  async updateAffiliation(id, data = {}) {
    if (opsOnline()) {
      const existing = await opsGetById(AFFILIATIONS, id)
      if (existing?.success) {
        return opsUpsertItem(AFFILIATIONS, {
          ...existing.data,
          ...data,
          id,
          updatedAt: new Date().toISOString(),
        })
      }
      if (existing && !existing.success) return existing
    }
    return apiClient.put(`/api/v1/pro/affiliations/${id}`, data)
  },

  // ==========================================================================
  // 3. STATUTORY PERMITS & NOCs
  // ==========================================================================

  async getPermits(params = {}) {
    return listCollection(PERMITS, params, '/api/v1/pro/permits')
  },

  async getPermitById(id) {
    if (opsOnline()) {
      const res = await opsGetById(PERMITS, id)
      if (res) return res
    }
    return apiClient.get(`/api/v1/pro/permits/${id}`)
  },

  async createPermit(data = {}) {
    const validation = validateRequired(data, [
      'permitType',
      'permitNumber',
      'issuingAuthority',
      'issueDate',
      'expiryDate',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const payload = {
      ...data,
      id: data.id || generateUniqueId('PERMIT'),
      status: data.status || 'Valid',
      createdAt: data.createdAt || new Date().toISOString(),
    }

    if (opsOnline()) {
      const res = await opsCreate(PERMITS, payload, () => payload.id)
      if (res) return res
    }
    return apiClient.post('/api/v1/pro/permits', payload)
  },

  async updatePermit(id, data = {}) {
    if (opsOnline()) {
      const existing = await opsGetById(PERMITS, id)
      if (existing?.success) {
        return opsUpsertItem(PERMITS, {
          ...existing.data,
          ...data,
          id,
          updatedAt: new Date().toISOString(),
        })
      }
      if (existing && !existing.success) return existing
    }
    return apiClient.put(`/api/v1/pro/permits/${id}`, data)
  },

  async renewPermit(id, renewalData = {}) {
    const patch = {
      status: 'Renewal In-Progress',
      ...renewalData,
      lastRenewalInitiatedDate: new Date().toISOString().split('T')[0],
    }

    if (opsOnline()) {
      const existing = await opsGetById(PERMITS, id)
      if (existing?.success) {
        return opsUpsertItem(PERMITS, {
          ...existing.data,
          ...patch,
          id,
          updatedAt: new Date().toISOString(),
        })
      }
      if (existing && !existing.success) return existing
    }
    return apiClient.patch(`/api/v1/pro/permits/${id}`, patch)
  },

  // ==========================================================================
  // 4. GOVERNMENT INSPECTIONS
  // ==========================================================================

  async getInspections(params = {}) {
    return listCollection(INSPECTIONS, params, '/api/v1/pro/inspections')
  },

  async getInspectionById(id) {
    if (opsOnline()) {
      const res = await opsGetById(INSPECTIONS, id)
      if (res) return res
    }
    return apiClient.get(`/api/v1/pro/inspections/${id}`)
  },

  async createInspection(data = {}) {
    const validation = validateRequired(data, [
      'inspectionDate',
      'inspectingBody',
      'purpose',
      'status',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const payload = {
      ...data,
      id: data.id || generateUniqueId('INSP'),
      createdAt: data.createdAt || new Date().toISOString(),
    }

    if (opsOnline()) {
      const res = await opsCreate(INSPECTIONS, payload, () => payload.id)
      if (res) return res
    }
    return apiClient.post('/api/v1/pro/inspections', payload)
  },

  async updateInspection(id, data = {}) {
    if (opsOnline()) {
      const existing = await opsGetById(INSPECTIONS, id)
      if (existing?.success) {
        return opsUpsertItem(INSPECTIONS, {
          ...existing.data,
          ...data,
          id,
          updatedAt: new Date().toISOString(),
        })
      }
      if (existing && !existing.success) return existing
    }
    return apiClient.put(`/api/v1/pro/inspections/${id}`, data)
  },

  // ==========================================================================
  // 5. PRO TEAM GIVEN DATA FOR ERP TEAM (ERP DATA HANDOVERS)
  // ==========================================================================

  async getErpHandovers(params = {}) {
    ensureProStores()
    if (opsOnline()) {
      const res = await opsGetAll(HANDOVERS)
      if (!res) {
        const handovers = filterHandovers(mockAdapter.stores['pro_erp_handovers'] || [], params)
        return createSuccessResponse(handovers, { total: handovers.length })
      }
      if (!res.success) return res
      const handovers = filterHandovers(res.data || [], params)
      return createSuccessResponse(handovers, { total: handovers.length })
    }

    const handovers = filterHandovers(mockAdapter.stores['pro_erp_handovers'] || [], params)
    return createSuccessResponse(handovers, { total: handovers.length })
  },

  async getErpHandoverById(id) {
    ensureProStores()
    if (opsOnline()) {
      const byId = await opsGetById(HANDOVERS, id)
      if (byId?.success) return byId
      const all = await opsGetAll(HANDOVERS)
      if (all?.success) {
        const item = (all.data || []).find((h) => String(h.id) === String(id) || h.batchId === id)
        if (item) return createSuccessResponse(item)
      }
      if (byId && !byId.success && byId.error !== 'Record not found') return byId
      return createErrorResponse(`ERP handover batch ${id} not found.`)
    }

    const item = findHandoverLocal(id)
    if (!item) return createErrorResponse(`ERP handover batch ${id} not found.`)
    return createSuccessResponse(item)
  },

  async createErpHandover(data = {}) {
    ensureProStores()
    const validation = validateRequired(data, [
      'dataCategory',
      'description',
      'handoverBy',
      'receivedBy',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const year = new Date().getFullYear()
    const id = data.id || generateUniqueId('HANDOVER')
    const newHandover = {
      id,
      batchId: data.batchId || `ERP-BATCH-${year}-${String(id).slice(-4)}`,
      date: data.date || new Date().toISOString().split('T')[0],
      dataCategory: data.dataCategory,
      description: data.description,
      handoverBy: data.handoverBy,
      receivedBy: data.receivedBy,
      recordCount: Number(data.recordCount) || 1,
      status: data.status || 'Submitted',
      attachment: data.attachment || null,
      remarks: data.remarks || '',
      revisionNotes: data.revisionNotes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    if (opsOnline()) {
      const res = await opsCreate(HANDOVERS, newHandover, () => newHandover.id)
      if (res) return res
    }

    mockAdapter.stores['pro_erp_handovers'].unshift(newHandover)
    mockAdapter.persistStore('pro_erp_handovers')
    return createSuccessResponse(newHandover)
  },

  async updateErpHandover(id, data = {}) {
    ensureProStores()
    if (data.status && !VALID_HANDOVER_STATUSES.includes(data.status)) {
      return createErrorResponse(
        `Invalid handover status: '${data.status}'. Permissible statuses: ${VALID_HANDOVER_STATUSES.join(', ')}`,
      )
    }

    if (opsOnline()) {
      const existingRes = await this.getErpHandoverById(id)
      if (!existingRes.success) return existingRes
      const updated = {
        ...existingRes.data,
        ...data,
        id: existingRes.data.id,
        updatedAt: new Date().toISOString(),
      }
      return opsUpsertItem(HANDOVERS, updated)
    }

    const handovers = mockAdapter.stores['pro_erp_handovers'] || []
    const index = handovers.findIndex((h) => String(h.id) === String(id) || h.batchId === id)
    if (index === -1) return createErrorResponse(`ERP handover batch ${id} not found.`)

    const updated = {
      ...handovers[index],
      ...data,
      updatedAt: new Date().toISOString(),
    }
    handovers[index] = updated
    mockAdapter.persistStore('pro_erp_handovers')
    return createSuccessResponse(updated)
  },

  async deleteErpHandover(id) {
    ensureProStores()
    if (opsOnline()) {
      const existingRes = await this.getErpHandoverById(id)
      if (!existingRes.success) return existingRes
      return opsDelete(HANDOVERS, existingRes.data.id)
    }

    const handovers = mockAdapter.stores['pro_erp_handovers'] || []
    const index = handovers.findIndex((h) => String(h.id) === String(id) || h.batchId === id)
    if (index === -1) return createErrorResponse(`ERP handover batch ${id} not found.`)
    const removed = handovers.splice(index, 1)[0]
    mockAdapter.persistStore('pro_erp_handovers')
    return createSuccessResponse(removed)
  },

  // ==========================================================================
  // 6. DAILY WORK UPDATES
  // ==========================================================================

  async getDailyWorkUpdates(params = {}) {
    ensureProStores()
    if (opsOnline()) {
      const res = await opsGetAll(DAILY_UPDATES)
      if (!res) {
        const updates = filterDailyUpdates(mockAdapter.stores['pro_daily_updates'] || [], params)
        return createSuccessResponse(updates, { total: updates.length })
      }
      if (!res.success) return res
      const updates = filterDailyUpdates(res.data || [], params)
      return createSuccessResponse(updates, { total: updates.length })
    }

    const updates = filterDailyUpdates(mockAdapter.stores['pro_daily_updates'] || [], params)
    return createSuccessResponse(updates, { total: updates.length })
  },

  async getDailyWorkUpdateById(id) {
    ensureProStores()
    if (opsOnline()) {
      const res = await opsGetById(DAILY_UPDATES, id)
      if (res) {
        if (res.success) return res
        return createErrorResponse(`Daily work update ${id} not found.`)
      }
    }

    const item = findDailyUpdateLocal(id)
    if (!item) return createErrorResponse(`Daily work update ${id} not found.`)
    return createSuccessResponse(item)
  },

  async createDailyWorkUpdate(data = {}) {
    ensureProStores()
    const validation = validateRequired(data, [
      'date',
      'officerName',
      'authoritiesVisited',
      'licensingMatter',
      'meetingSummary',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const newUpdate = {
      id: data.id || generateUniqueId('DWU'),
      date: data.date,
      officerId: data.officerId || 'PRO-EMP-01',
      officerName: data.officerName,
      authoritiesVisited: Array.isArray(data.authoritiesVisited)
        ? data.authoritiesVisited
        : [data.authoritiesVisited],
      licensingMatter: data.licensingMatter,
      meetingSummary: data.meetingSummary,
      documentsHandled: data.documentsHandled || 'General documentation',
      nextFollowUpDate: data.nextFollowUpDate || null,
      status: data.status || 'Completed',
      remarks: data.remarks || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    if (opsOnline()) {
      const res = await opsCreate(DAILY_UPDATES, newUpdate, () => newUpdate.id)
      if (res) return res
    }

    mockAdapter.stores['pro_daily_updates'].unshift(newUpdate)
    mockAdapter.persistStore('pro_daily_updates')
    return createSuccessResponse(newUpdate)
  },

  async updateDailyWorkUpdate(id, data = {}) {
    ensureProStores()
    if (opsOnline()) {
      const existing = await opsGetById(DAILY_UPDATES, id)
      if (existing?.success) {
        return opsUpsertItem(DAILY_UPDATES, {
          ...existing.data,
          ...data,
          id,
          updatedAt: new Date().toISOString(),
        })
      }
      if (existing && !existing.success) {
        return createErrorResponse(`Daily work update ${id} not found.`)
      }
    }

    const updates = mockAdapter.stores['pro_daily_updates'] || []
    const index = updates.findIndex((u) => String(u.id) === String(id))
    if (index === -1) return createErrorResponse(`Daily work update ${id} not found.`)

    const updated = {
      ...updates[index],
      ...data,
      updatedAt: new Date().toISOString(),
    }
    updates[index] = updated
    mockAdapter.persistStore('pro_daily_updates')
    return createSuccessResponse(updated)
  },

  async deleteDailyWorkUpdate(id) {
    ensureProStores()
    if (opsOnline()) {
      const existing = await opsGetById(DAILY_UPDATES, id)
      if (existing?.success) return opsDelete(DAILY_UPDATES, id)
      if (existing && !existing.success) {
        return createErrorResponse(`Daily work update ${id} not found.`)
      }
    }

    const updates = mockAdapter.stores['pro_daily_updates'] || []
    const index = updates.findIndex((u) => String(u.id) === String(id))
    if (index === -1) return createErrorResponse(`Daily work update ${id} not found.`)
    const removed = updates.splice(index, 1)[0]
    mockAdapter.persistStore('pro_daily_updates')
    return createSuccessResponse(removed)
  },

  // ==========================================================================
  // 7. COMPLIANCE CALENDAR & SUMMARY STATS
  // ==========================================================================

  async getComplianceCalendar(params = {}) {
    const [corrRes, permitRes, inspRes] = await Promise.all([
      this.getCorrespondence(params),
      this.getPermits(params),
      this.getInspections(params),
    ])

    const calendarItems = []

    if (corrRes.success && Array.isArray(corrRes.data)) {
      corrRes.data.forEach((c) => {
        if (c.statutoryDeadline) {
          calendarItems.push({
            id: `CAL-CORR-${c.id}`,
            title: `Statutory Deadline: ${c.subject}`,
            date: c.statutoryDeadline,
            type: 'Correspondence',
            department: c.governmentDepartment,
            status: c.complianceStatus,
            priority: c.escalationLevel === 'Critical Escalated to JD/MD' ? 'Critical' : 'Normal',
            refId: c.id,
          })
        }
      })
    }

    if (permitRes.success && Array.isArray(permitRes.data)) {
      permitRes.data.forEach((p) => {
        if (p.expiryDate) {
          calendarItems.push({
            id: `CAL-PERMIT-${p.id}`,
            title: `Permit Expiry: ${p.permitType}`,
            date: p.expiryDate,
            type: 'Permit Renewal',
            department: p.issuingAuthority,
            status: p.status,
            priority: p.status === 'Renewal Due' ? 'Urgent' : 'Normal',
            refId: p.id,
          })
        }
      })
    }

    if (inspRes.success && Array.isArray(inspRes.data)) {
      inspRes.data.forEach((i) => {
        calendarItems.push({
          id: `CAL-INSP-${i.id}`,
          title: `Inspection: ${i.inspectingBody}`,
          date: i.inspectionDate,
          type: 'Government Inspection',
          department: i.inspectingBody,
          status: i.status,
          priority: i.status === 'Action Required' ? 'Urgent' : 'Normal',
          refId: i.id,
        })
      })
    }

    calendarItems.sort((a, b) => new Date(a.date) - new Date(b.date))
    return createSuccessResponse(calendarItems, { total: calendarItems.length })
  },

  async getComplianceStats() {
    ensureProStores()
    const [corr, permits, inspections, handovers, dailyUpdates] = await Promise.all([
      this.getCorrespondence(),
      this.getPermits(),
      this.getInspections(),
      this.getErpHandovers(),
      this.getDailyWorkUpdates(),
    ])

    const pendingCorr = (corr.data || []).filter((c) => c.complianceStatus !== 'Complied & Closed').length
    const renewalDuePermits = (permits.data || []).filter(
      (p) => p.status === 'Renewal Due' || p.status === 'Renewal In-Progress',
    ).length
    const actionRequiredInspections = (inspections.data || []).filter(
      (i) => i.status === 'Action Required',
    ).length
    const pendingHandovers = (handovers.data || []).filter(
      (h) => h.status === 'Submitted' || h.status === 'In Review',
    ).length
    const pendingDailyVisits = (dailyUpdates.data || []).filter(
      (d) => d.status === 'Pending Follow-up',
    ).length

    return createSuccessResponse({
      totalCorrespondence: corr.data?.length || 0,
      pendingCorrespondence: pendingCorr,
      activePermits: (permits.data || []).filter((p) => p.status === 'Valid').length,
      permitsNeedingAttention: renewalDuePermits,
      totalInspections: inspections.data?.length || 0,
      actionRequiredInspections,
      totalErpHandovers: handovers.data?.length || 0,
      pendingErpHandovers: pendingHandovers,
      totalDailyUpdates: dailyUpdates.data?.length || 0,
      pendingDailyVisits,
    })
  },
}
