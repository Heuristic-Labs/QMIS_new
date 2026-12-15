/**
 * Physical File Room & Archives Domain Service
 * Prefers campus ops collections when signed in; falls back to legacy mock
 * apiClient / mockAdapter (including INITIAL_* seeds) when ops is offline.
 *
 * Ops mapping:
 *   fileroom-register        → getFiles / getFileById / registerFile / updateFile / renameFile / deleteFile
 *   fileroom-inward          → getInwardRegister / logInward
 *   fileroom-issues          → getOutwardRegister / requestCheckout / returnPhysicalFile
 *   fileroom-disposals       → getDisposals / scheduleDisposal / getDisposalCertificate
 *   fileroom-access-requests → getAccessRequests / createAccessRequest / updateAccessRequest
 *   fileroom-activities      → getActivities / logActivity
 */

import { apiClient } from '../api/apiClient.js'
import { mockAdapter } from '../api/mockAdapter.js'
import {
  generateUniqueId,
  validateRequired,
  createStorageLocation,
  CONFIDENTIALITY_TIERS,
} from '../models/index.js'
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

const REGISTER = 'fileroom-register'
const INWARD = 'fileroom-inward'
const ISSUES = 'fileroom-issues'
const DISPOSALS = 'fileroom-disposals'
const ACCESS = 'fileroom-access-requests'
const ACTIVITIES = 'fileroom-activities'

const INITIAL_DISPOSALS_SEED = [
  {
    id: 'DISP-2026-001',
    fileId: 'FILE-2026-OLD-01',
    fileRefNo: 'FIN/AUDIT/2018-19/VOUCH-12',
    fileName: 'Financial Audit Vouchers & Cash Receipts (FY 2018-2019)',
    category: 'Financial Audit Registers, Ledgers & Vouchers',
    ownerDepartment: 'Finance',
    retentionRule: '3 Years Audit Clearance',
    disposalMethod: 'Shredding',
    scheduledDate: '2026-02-15',
    disposalDate: '2026-02-16',
    boardResolutionNo: 'BOM-RES-2026/44',
    authorizedBy: 'Dr. V. Thirunavukkarasu (Managing Director)',
    witnesses: 'K. Rajendran (Custodian), S. Meenakshi (Internal Auditor)',
    certificateNumber: 'CERT-DISP-2026-001',
    status: 'Completed',
    remarks: 'Industrial cross-cut shredding witnessed and certified per statutory archival guidelines.',
  },
  {
    id: 'DISP-2026-002',
    fileId: 'FILE-2026-OLD-02',
    fileRefNo: 'PROC/TENDER/2019/COMP-04',
    fileName: 'Campus Canteen Vendor Bids & Quotation Comparative Sheets (2019)',
    category: 'Procurement, Vendor Agreements & Contracts',
    ownerDepartment: 'Operations / Facilities',
    retentionRule: '5 Years Post-Graduation',
    disposalMethod: 'Incineration',
    scheduledDate: '2026-03-01',
    disposalDate: '2026-03-02',
    boardResolutionNo: 'BOM-RES-2026/52',
    authorizedBy: 'Dr. K. S. Sundaram (Joint Director)',
    witnesses: 'K. Rajendran (Custodian), M. Parthiban (Facilities Manager)',
    certificateNumber: 'CERT-DISP-2026-002',
    status: 'Completed',
    remarks: 'Eco-incineration executed post statutory retention timeline expiration.',
  },
]

const INITIAL_ACTIVITIES_SEED = [
  {
    id: 'ACT-FLR-001',
    timestamp: '2026-03-12T09:30:00Z',
    action: 'FILE_REGISTERED',
    fileRefNo: 'EXAM/CBSE/X/2026/TAB-01',
    fileName: 'CBSE Grade 10 Pre-Board Tabulation Dossier',
    actor: 'K. Rajendran (Custodian)',
    department: 'Academics',
    details: 'Physical dossier cataloged into Rack A, Shelf 01, Box 01.',
  },
  {
    id: 'ACT-FLR-002',
    timestamp: '2026-03-11T14:15:00Z',
    action: 'FILE_CHECKOUT',
    fileRefNo: 'LEGAL/CAMPUS/2026/DEED-01',
    fileName: 'Institutional Land Ownership Title Deeds',
    actor: 'R. Vijayaraghavan',
    department: 'Administration',
    details: 'Checked out for CBSE Land Ceiling Verification (MD Approved).',
  },
  {
    id: 'ACT-FLR-003',
    timestamp: '2026-03-10T11:45:00Z',
    action: 'FILE_RENAMED',
    fileRefNo: 'GOVT/AFFIL/2025/NOC-02',
    fileName: 'CBSE Senior Secondary Affiliation Renewal Dossier',
    actor: 'K. Rajendran (Custodian)',
    department: 'PRO',
    details: 'File renamed from "Draft Affiliation Papers" to official title.',
  },
  {
    id: 'ACT-FLR-004',
    timestamp: '2026-03-08T16:20:00Z',
    action: 'DISPOSAL_CERTIFIED',
    fileRefNo: 'FIN/AUDIT/2018-19/VOUCH-12',
    fileName: 'Financial Audit Vouchers & Cash Receipts (FY 2018-2019)',
    actor: 'Dr. V. Thirunavukkarasu (MD)',
    department: 'Finance',
    details: 'Disposal certificate CERT-DISP-2026-001 issued following shredding.',
  },
]

const INITIAL_ACCESS_REQUESTS_SEED = [
  {
    id: 'REQ-FLR-2026-001',
    fileId: 'FILE-2026-005',
    fileRefNo: 'LEGAL/CAMPUS/2026/DEED-01',
    fileName: 'Institutional Land Ownership Title Deeds, Patta & DTCP Approvals',
    category: 'Institutional Legal Deeds, DTCP Blueprints & Title Deeds',
    confidentiality: 'Strictly Confidential / MD Approval Only',
    requestedById: 'EMP-ADM-004',
    requestedByName: 'R. Vijayaraghavan',
    department: 'Administration',
    departmentHeadApprover: 'K. Narayanaswamy (Admin Head)',
    departmentHeadApprovalStatus: 'Approved',
    purpose: 'Annual statutory land ceiling verification for CBSE renewal',
    requestDate: '2026-03-01',
    status: 'Pending Approval',
    approvalRequired: 'Managing Director',
    approvedBy: null,
    approvalTimestamp: null,
    isReturnable: 'Returnable',
  },
  {
    id: 'REQ-FLR-2026-002',
    fileId: 'FILE-2026-001',
    fileRefNo: 'EXAM/CBSE/X/2025-26/TAB-01',
    fileName: 'Grade 10 CBSE Board Examination Tabulation Register',
    category: 'Examination Tabulation & Result Sheets',
    confidentiality: 'Executive Confidential (HOD / JD Sign-off)',
    requestedById: 'EMP-TCH-008',
    requestedByName: 'M. Anand',
    department: 'Academics',
    departmentHeadApprover: 'Dr. Aruna Ramesh (Academic Dean)',
    departmentHeadApprovalStatus: 'Approved',
    purpose: 'Cross-verifying subject average percentiles for term review',
    requestDate: '2026-03-08',
    status: 'Pending Approval',
    approvalRequired: 'Joint Director',
    approvedBy: null,
    approvalTimestamp: null,
    isReturnable: 'Returnable',
  },
  {
    id: 'REQ-FLR-2026-003',
    fileId: 'FILE-2026-002',
    fileRefNo: 'FIN/AUDIT/2024-25/LED-01',
    fileName: 'Statutory Financial Audit Day Book & General Ledger',
    category: 'Financial Audit Registers, Ledgers & Vouchers',
    confidentiality: 'Department Restricted',
    requestedById: 'EMP-FIN-019',
    requestedByName: 'S. Ramanathan',
    department: 'Finance',
    departmentHeadApprover: 'P. Sundaram (Finance Head)',
    departmentHeadApprovalStatus: 'Pending Dept Head',
    purpose: 'Quarterly balance reconciliation for External Auditor',
    requestDate: '2026-03-11',
    status: 'Pending Dept Head',
    approvalRequired: 'Department Head',
    approvedBy: null,
    approvalTimestamp: null,
    isReturnable: 'Returnable',
  },
]

const STUDENT_STAFF_CATEGORIES = [
  'Student Academic & Cumulative Records',
  'Student Transfer Certificates (TC) & Clearance Stubs',
  'Staff Dossiers, Service Books & Police Verifications',
]

/** Seed mockAdapter stores only when ops is offline (preserves prior localStorage behaviour). */
const ensureStores = () => {
  if (opsOnline()) return
  if (mockAdapter && mockAdapter.stores) {
    if (!mockAdapter.stores['fileroom_disposals'] || mockAdapter.stores['fileroom_disposals'].length === 0) {
      mockAdapter.stores['fileroom_disposals'] = mockAdapter.loadStore('fileroom_disposals', INITIAL_DISPOSALS_SEED)
    }
    if (!mockAdapter.stores['fileroom_activities'] || mockAdapter.stores['fileroom_activities'].length === 0) {
      mockAdapter.stores['fileroom_activities'] = mockAdapter.loadStore('fileroom_activities', INITIAL_ACTIVITIES_SEED)
    }
    if (!mockAdapter.stores['fileroom_access_requests'] || mockAdapter.stores['fileroom_access_requests'].length === 0) {
      mockAdapter.stores['fileroom_access_requests'] = mockAdapter.loadStore(
        'fileroom_access_requests',
        INITIAL_ACCESS_REQUESTS_SEED,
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

function filterFiles(files, params = {}) {
  let next = files
  if (params.fromDate || params.toDate) {
    next = next.filter((f) => {
      const fileDate = f.accessionDate || f.lastMovementDate || f.createdAt?.split('T')[0] || ''
      if (!fileDate) return true
      if (params.fromDate && fileDate < params.fromDate) return false
      if (params.toDate && fileDate > params.toDate) return false
      return true
    })
  }
  if (params.accessionDate) {
    next = next.filter((f) => {
      const fileDate = f.accessionDate || f.lastMovementDate || f.createdAt?.split('T')[0] || ''
      return fileDate === params.accessionDate
    })
  }
  if (params.excludeStudentStaff) {
    next = next.filter((f) => !STUDENT_STAFF_CATEGORIES.includes(f.category))
  }
  if (params.ownerDepartment && params.ownerDepartment !== 'ALL') {
    next = next.filter((f) => f.ownerDepartment === params.ownerDepartment)
  }
  if (params.status && params.status !== 'ALL') {
    next = next.filter((f) => f.currentLocationStatus === params.status || f.status === params.status)
  }
  if (params.search) {
    const q = String(params.search).toLowerCase().trim()
    next = next.filter(
      (f) =>
        f.fileName?.toLowerCase().includes(q) ||
        f.fileRefNo?.toLowerCase().includes(q) ||
        f.category?.toLowerCase().includes(q) ||
        f.ownerDepartment?.toLowerCase().includes(q),
    )
  }
  return next
}

function filterAccessRequests(rows, params = {}) {
  let requests = rows
  if (params.status && params.status !== 'ALL') {
    requests = requests.filter((r) => r.status === params.status)
  }
  if (params.search) {
    const q = params.search.toLowerCase().trim()
    requests = requests.filter(
      (r) =>
        r.fileName?.toLowerCase().includes(q) ||
        r.fileRefNo?.toLowerCase().includes(q) ||
        r.requestedByName?.toLowerCase().includes(q) ||
        r.department?.toLowerCase().includes(q),
    )
  }
  return requests
}

function filterDisposals(rows, params = {}) {
  let disposals = rows
  if (params.status && params.status !== 'ALL') {
    disposals = disposals.filter((d) => d.status === params.status)
  }
  if (params.search) {
    const q = params.search.toLowerCase().trim()
    disposals = disposals.filter(
      (d) =>
        d.fileName?.toLowerCase().includes(q) ||
        d.fileRefNo?.toLowerCase().includes(q) ||
        d.certificateNumber?.toLowerCase().includes(q) ||
        d.disposalMethod?.toLowerCase().includes(q),
    )
  }
  return disposals
}

function filterActivities(rows, params = {}) {
  let activities = rows
  if (params.action && params.action !== 'ALL') {
    activities = activities.filter((a) => a.action === params.action)
  }
  if (params.department && params.department !== 'ALL') {
    activities = activities.filter((a) => a.department === params.department)
  }
  if (params.fromDate || params.toDate) {
    activities = activities.filter((a) => {
      const actDate = a.timestamp?.split('T')[0] || ''
      if (params.fromDate && actDate < params.fromDate) return false
      if (params.toDate && actDate > params.toDate) return false
      return true
    })
  }
  if (params.search) {
    const q = params.search.toLowerCase().trim()
    activities = activities.filter(
      (a) =>
        a.fileName?.toLowerCase().includes(q) ||
        a.fileRefNo?.toLowerCase().includes(q) ||
        a.actor?.toLowerCase().includes(q) ||
        a.details?.toLowerCase().includes(q),
    )
  }
  return activities
}

function isStrictlyConfidential(file) {
  const value = String(file?.confidentiality || '')
  return (
    value === CONFIDENTIALITY_TIERS.STRICTLY_CONFIDENTIAL ||
    value.includes('Strictly Confidential') ||
    value.includes('MD Approval')
  )
}

export const fileRoomService = {
  // ==========================================================================
  // 1. FILE MASTER REPOSITORY
  // ==========================================================================

  async getFiles(params = {}) {
    ensureStores()
    if (opsOnline()) {
      const res = await opsGetAll(REGISTER)
      if (!res) {
        const mockRes = await apiClient.get('/api/v1/fileroom/files', { params })
        if (!mockRes.success || !Array.isArray(mockRes.data)) return mockRes
        const files = filterFiles(mockRes.data, params)
        return createSuccessResponse(files, { total: files.length })
      }
      if (!res.success) return res
      const files = filterFiles(res.data || [], params)
      return createSuccessResponse(files, { total: files.length })
    }

    const res = await apiClient.get('/api/v1/fileroom/files', { params })
    if (!res.success || !Array.isArray(res.data)) return res
    const files = filterFiles(res.data, params)
    return createSuccessResponse(files, { total: files.length })
  },

  async getFileById(id) {
    if (opsOnline()) {
      const res = await opsGetById(REGISTER, id)
      if (res) return res
    }
    return apiClient.get(`/api/v1/fileroom/files/${id}`)
  },

  async registerFile(fileData = {}) {
    ensureStores()
    const validation = validateRequired(fileData, [
      'fileRefNo',
      'fileName',
      'category',
      'ownerDepartment',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const today = new Date().toISOString().split('T')[0]
    const payload = {
      ...fileData,
      id: fileData.id || generateUniqueId('FILE'),
      storageLocation: createStorageLocation(fileData.storageLocation || {}),
      confidentiality: fileData.confidentiality || CONFIDENTIALITY_TIERS.STANDARD,
      currentLocationStatus: fileData.currentLocationStatus || 'In File Room',
      accessionDate: fileData.accessionDate || today,
      lastMovementDate: today,
      isReturnable: fileData.isReturnable ?? 'Returnable',
      attachment: fileData.attachment || null,
      heldByUserId: null,
      heldByUserName: null,
      heldByUserDept: null,
      createdAt: new Date().toISOString(),
    }

    let res
    if (opsOnline()) {
      res = await opsCreate(REGISTER, payload, () => payload.id)
      if (!res) res = await apiClient.post('/api/v1/fileroom/files', payload)
    } else {
      res = await apiClient.post('/api/v1/fileroom/files', payload)
    }

    if (res?.success) {
      await this.logActivity({
        action: 'FILE_REGISTERED',
        fileRefNo: res.data.fileRefNo,
        fileName: res.data.fileName,
        actor: fileData.registeredBy || 'File Room Custodian',
        department: res.data.ownerDepartment,
        details: `Physical file accessioned into ${res.data.storageLocation?.cupboardRack || 'Rack'}, ${res.data.storageLocation?.shelfLevel || 'Shelf'}.`,
      })
    }
    return res
  },

  async updateFile(id, fileData = {}) {
    ensureStores()
    const patch = { ...fileData }
    if (patch.storageLocation) {
      patch.storageLocation = createStorageLocation(patch.storageLocation)
    }

    let res
    if (opsOnline()) {
      const existing = await opsGetById(REGISTER, id)
      if (existing?.success) {
        const merged = { ...existing.data, ...patch, id, updatedAt: new Date().toISOString() }
        res = await opsUpsertItem(REGISTER, merged)
      }
      if (!res) res = await apiClient.put(`/api/v1/fileroom/files/${id}`, patch)
    } else {
      res = await apiClient.put(`/api/v1/fileroom/files/${id}`, patch)
    }

    if (res?.success) {
      await this.logActivity({
        action: 'FILE_UPDATED',
        fileRefNo: res.data.fileRefNo,
        fileName: res.data.fileName,
        actor: fileData.updatedBy || 'File Room Custodian',
        department: res.data.ownerDepartment,
        details: 'File metadata updated.',
      })
    }
    return res
  },

  async renameFile(id, newFileName) {
    ensureStores()
    if (!newFileName || typeof newFileName !== 'string' || newFileName.trim().length < 3) {
      return createErrorResponse('File name must be at least 3 characters.')
    }
    const trimmed = newFileName.trim()

    if (opsOnline()) {
      const fileRes = await opsGetById(REGISTER, id)
      let file = fileRes?.success ? fileRes.data : null
      if (!file) {
        const all = await opsGetAll(REGISTER)
        file = (all?.data || []).find(
          (f) => String(f.id) === String(id) || f.fileRefNo === id,
        )
      }
      if (!file) return createErrorResponse(`File ${id} not found.`)

      const oldName = file.fileName
      const updated = {
        ...file,
        fileName: trimmed,
        updatedAt: new Date().toISOString(),
      }
      const saveRes = await opsUpsertItem(REGISTER, updated)
      if (!saveRes?.success) return saveRes || createErrorResponse('Failed to rename file.')

      const issuesRes = await opsGetAll(ISSUES)
      if (issuesRes?.success) {
        const related = (issuesRes.data || []).filter(
          (item) => String(item.fileId) === String(file.id) || item.fileRefNo === file.fileRefNo,
        )
        for (const item of related) {
          await opsUpsertItem(ISSUES, { ...item, fileName: trimmed })
        }
      }

      await this.logActivity({
        action: 'FILE_RENAMED',
        fileRefNo: file.fileRefNo,
        fileName: trimmed,
        actor: 'File Room Custodian',
        department: file.ownerDepartment,
        details: `Renamed from "${oldName}" to "${trimmed}".`,
      })
      return createSuccessResponse(updated)
    }

    const filesCollection = mockAdapter.stores['fileroom_files'] || []
    const file = filesCollection.find((f) => String(f.id) === String(id) || f.fileRefNo === id)
    if (!file) return createErrorResponse(`File ${id} not found.`)

    const oldName = file.fileName
    file.fileName = trimmed
    file.updatedAt = new Date().toISOString()
    mockAdapter.persistStore('fileroom_files')

    const outwardCollection = mockAdapter.stores['fileroom_outward'] || []
    outwardCollection.forEach((item) => {
      if (String(item.fileId) === String(file.id) || item.fileRefNo === file.fileRefNo) {
        item.fileName = trimmed
      }
    })
    mockAdapter.persistStore('fileroom_outward')

    await this.logActivity({
      action: 'FILE_RENAMED',
      fileRefNo: file.fileRefNo,
      fileName: trimmed,
      actor: 'File Room Custodian',
      department: file.ownerDepartment,
      details: `Renamed from "${oldName}" to "${trimmed}".`,
    })
    return createSuccessResponse(file)
  },

  async deleteFile(id) {
    ensureStores()
    if (opsOnline()) {
      const res = await opsDelete(REGISTER, id)
      if (res) return res
    }
    return apiClient.delete(`/api/v1/fileroom/files/${id}`)
  },

  // ==========================================================================
  // 2. INWARD COURIER / DEPOSIT REGISTER
  // ==========================================================================

  async getInwardRegister(params = {}) {
    return listCollection(INWARD, params, '/api/v1/fileroom/inward')
  },

  async logInward(inwardData = {}) {
    ensureStores()
    const validation = validateRequired(inwardData, [
      'fileName',
      'receivedFrom',
      'department',
      'receivedByCustodian',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const payload = {
      ...inwardData,
      id: inwardData.id || generateUniqueId('INW'),
      inwardDate: inwardData.inwardDate || new Date().toISOString(),
      documentCount: Number(inwardData.documentCount) || 1,
      physicalCondition: inwardData.physicalCondition || 'Good',
    }

    let res
    if (opsOnline()) {
      res = await opsCreate(INWARD, payload, () => payload.id)
      if (!res) res = await apiClient.post('/api/v1/fileroom/inward', payload)
    } else {
      res = await apiClient.post('/api/v1/fileroom/inward', payload)
    }

    if (res?.success) {
      await this.logActivity({
        action: 'INWARD_DEPOSIT',
        fileRefNo: res.data.fileRefNo || 'INW-NEW',
        fileName: res.data.fileName,
        actor: res.data.receivedByCustodian,
        department: res.data.department,
        details: `Received from ${res.data.receivedFrom}. Condition: ${res.data.physicalCondition}.`,
      })
    }
    return res
  },

  // ==========================================================================
  // 3. OUTWARD CHECKOUT & BORROWING WORKFLOW
  // ==========================================================================

  async getOutwardRegister(params = {}) {
    ensureStores()
    return listCollection(ISSUES, params, '/api/v1/fileroom/outward')
  },

  async requestCheckout(data = {}) {
    ensureStores()
    const checkoutData = {
      ...data,
      requestedById: data.requestedById || data.borrowerId || data.requestedByName || 'STAFF-001',
      requestedByName: data.requestedByName || data.borrowerName,
    }
    const validation = validateRequired(checkoutData, [
      'fileId',
      'requestedById',
      'requestedByName',
      'purpose',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const isNonReturnable = data.isReturnable === 'Non-Returnable' || data.isReturnable === false

    if (opsOnline()) {
      const fileRes = await opsGetById(REGISTER, data.fileId)
      if (!fileRes?.success || !fileRes.data) {
        return fileRes || createErrorResponse(`File ${data.fileId} not found.`)
      }
      const file = { ...fileRes.data }

      if (file.currentLocationStatus === 'Checked Out / Issued') {
        return createErrorResponse(
          `File is currently unavailable (Status: Checked Out). Held by ${file.heldByUserName || 'staff'}.`,
        )
      }
      if (isStrictlyConfidential(file)) {
        if (data.approvalRole !== 'director' && data.approvalRole !== 'superadmin') {
          return createErrorResponse(
            'Strictly Confidential files require explicit Managing Director (MD) sign-off before release.',
          )
        }
      }

      const issueRecord = {
        id: generateUniqueId('ISS-FILE'),
        fileId: file.id,
        fileRefNo: file.fileRefNo,
        fileName: file.fileName,
        requestedById: checkoutData.requestedById,
        requestedByName: checkoutData.requestedByName,
        department: data.department || file.ownerDepartment,
        purpose: data.purpose || 'Official administrative review',
        approvalRequired: isStrictlyConfidential(file) ? 'Managing Director' : 'Joint Director',
        approvalStatus: 'Approved',
        approvedBy: data.approvedBy || 'Designated Approver',
        approvalTimestamp: new Date().toISOString(),
        issuedByCustodian: data.custodianName || 'File Room In-charge',
        issueDateTime: new Date().toISOString(),
        expectedReturnDate: isNonReturnable
          ? null
          : data.expectedReturnDate ||
            new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        actualReturnDate: null,
        receivingAcknowledgmentSigned: true,
        status: isNonReturnable ? 'Dispatched / Non-Returnable' : 'Issued',
        isReturnable: isNonReturnable ? 'Non-Returnable' : 'Returnable',
        returnCondition: null,
        custodianInspectionNotes: null,
        departmentHeadApprover: data.departmentHeadApprover || 'Department Head',
        departmentHeadApprovalStatus: data.departmentHeadApprovalStatus || 'Approved',
        acknowledgementAttachment: data.acknowledgementAttachment || null,
      }

      file.currentLocationStatus = isNonReturnable
        ? 'Dispatched / Non-Returnable'
        : 'Checked Out / Issued'
      file.heldByUserId = issueRecord.requestedById
      file.heldByUserName = issueRecord.requestedByName
      file.heldByUserDept = issueRecord.department
      file.lastMovementDate = issueRecord.issueDateTime.split('T')[0]
      file.updatedAt = new Date().toISOString()

      const issueSave = await opsCreate(ISSUES, issueRecord, () => issueRecord.id)
      if (!issueSave?.success) return issueSave || createErrorResponse('Failed to create checkout record.')
      const fileSave = await opsUpsertItem(REGISTER, file)
      if (!fileSave?.success) return fileSave || createErrorResponse('Failed to update file custody status.')

      await this.logActivity({
        action: 'FILE_CHECKOUT',
        fileRefNo: file.fileRefNo || 'ISS-FILE',
        fileName: file.fileName || 'Physical File',
        actor: data.requestedByName,
        department: data.department || file.ownerDepartment,
        details: isNonReturnable
          ? `Dispatched as Non-Returnable permanent issue to ${data.requestedByName}.`
          : `Issued to ${data.requestedByName}. Due: ${data.expectedReturnDate || '7 Days'}.`,
      })

      return createSuccessResponse({ file: fileSave.data || file, issueRecord: issueSave.data || issueRecord })
    }

    const checkoutPayload = {
      ...data,
      isReturnable: isNonReturnable ? 'Non-Returnable' : 'Returnable',
      status: isNonReturnable ? 'Dispatched / Non-Returnable' : 'Issued',
      expectedReturnDate: isNonReturnable ? null : data.expectedReturnDate,
      departmentHeadApprover: data.departmentHeadApprover || 'Department Head',
      departmentHeadApprovalStatus: data.departmentHeadApprovalStatus || 'Approved',
      acknowledgementAttachment: data.acknowledgementAttachment || null,
    }

    const res = await apiClient.post('/api/v1/fileroom/checkout', checkoutPayload)
    if (res.success) {
      if (isNonReturnable && res.data?.issueRecord) {
        res.data.issueRecord.status = 'Dispatched / Non-Returnable'
        res.data.issueRecord.isReturnable = 'Non-Returnable'
        res.data.issueRecord.expectedReturnDate = null
        res.data.issueRecord.acknowledgementAttachment = checkoutPayload.acknowledgementAttachment
        res.data.issueRecord.departmentHeadApprover = checkoutPayload.departmentHeadApprover
        res.data.issueRecord.departmentHeadApprovalStatus = checkoutPayload.departmentHeadApprovalStatus
        mockAdapter.persistStore('fileroom_outward')

        const files = mockAdapter.stores['fileroom_files'] || []
        const fileObj = files.find((f) => String(f.id) === String(data.fileId))
        if (fileObj) {
          fileObj.currentLocationStatus = 'Dispatched / Non-Returnable'
          mockAdapter.persistStore('fileroom_files')
        }
      } else if (res.data?.issueRecord) {
        res.data.issueRecord.isReturnable = 'Returnable'
        res.data.issueRecord.acknowledgementAttachment = checkoutPayload.acknowledgementAttachment
        res.data.issueRecord.departmentHeadApprover = checkoutPayload.departmentHeadApprover
        res.data.issueRecord.departmentHeadApprovalStatus = checkoutPayload.departmentHeadApprovalStatus
        mockAdapter.persistStore('fileroom_outward')
      }

      await this.logActivity({
        action: 'FILE_CHECKOUT',
        fileRefNo: res.data.file?.fileRefNo || 'ISS-FILE',
        fileName: res.data.file?.fileName || 'Physical File',
        actor: data.requestedByName,
        department: data.department || res.data.file?.ownerDepartment,
        details: isNonReturnable
          ? `Dispatched as Non-Returnable permanent issue to ${data.requestedByName}.`
          : `Issued to ${data.requestedByName}. Due: ${data.expectedReturnDate || '7 Days'}.`,
      })
    }
    return res
  },

  async returnPhysicalFile(issueId, data = {}) {
    ensureStores()

    if (opsOnline()) {
      const issueRes = await opsGetById(ISSUES, issueId)
      if (!issueRes?.success || !issueRes.data) {
        return issueRes || createErrorResponse(`Checkout record ${issueId} not found.`)
      }
      const issue = {
        ...issueRes.data,
        status: 'Returned',
        actualReturnDate: new Date().toISOString(),
        returnCondition: data.returnCondition || 'Good',
        custodianInspectionNotes: data.notes || 'Returned to assigned rack.',
      }

      let file = null
      if (issue.fileId) {
        const fileRes = await opsGetById(REGISTER, issue.fileId)
        if (fileRes?.success && fileRes.data) {
          file = {
            ...fileRes.data,
            currentLocationStatus: 'In File Room',
            heldByUserId: null,
            heldByUserName: null,
            heldByUserDept: null,
            lastMovementDate: new Date().toISOString().split('T')[0],
            updatedAt: new Date().toISOString(),
          }
          await opsUpsertItem(REGISTER, file)
        }
      }

      const saveIssue = await opsUpsertItem(ISSUES, issue)
      if (!saveIssue?.success) return saveIssue || createErrorResponse('Failed to update checkout record.')

      await this.logActivity({
        action: 'FILE_RETURNED',
        fileRefNo: file?.fileRefNo || issue.fileRefNo || 'RET-FILE',
        fileName: file?.fileName || issue.fileName || 'Physical File',
        actor: data.returnedBy || 'Borrowing Staff',
        department: file?.ownerDepartment || issue.department,
        details: `Restored to archive. Condition: ${data.returnCondition || 'Good'}.`,
      })

      return createSuccessResponse({ file, issue: saveIssue.data || issue })
    }

    const res = await apiClient.post(`/api/v1/fileroom/return/${issueId}`, data)
    if (res.success) {
      await this.logActivity({
        action: 'FILE_RETURNED',
        fileRefNo: res.data.file?.fileRefNo || 'RET-FILE',
        fileName: res.data.file?.fileName || 'Physical File',
        actor: data.returnedBy || 'Borrowing Staff',
        department: res.data.file?.ownerDepartment,
        details: `Restored to archive. Condition: ${data.returnCondition || 'Good'}.`,
      })
    }
    return res
  },

  async checkOverdueFiles() {
    ensureStores()
    const res = await this.getOutwardRegister()
    if (!res.success || !Array.isArray(res.data)) return res

    const today = new Date().toISOString().split('T')[0]
    const overdueIssues = []
    for (const issue of res.data) {
      if (issue.isReturnable === 'Non-Returnable' || issue.status === 'Dispatched / Non-Returnable') {
        continue
      }
      const isPastDue = Boolean(
        issue.expectedReturnDate && issue.expectedReturnDate < today && !issue.actualReturnDate,
      )
      if (issue.status === 'Issued' && isPastDue) {
        issue.status = 'Overdue'
        if (opsOnline()) {
          await opsUpsertItem(ISSUES, { ...issue, id: issue.id })
        }
      }
      if (issue.status === 'Overdue' || isPastDue) overdueIssues.push(issue)
    }

    return createSuccessResponse(overdueIssues, { total: overdueIssues.length })
  },

  // ==========================================================================
  // 4. ACCESS REQUISITIONS & MULTI-STAGE APPROVALS
  // ==========================================================================

  async getAccessRequests(params = {}) {
    ensureStores()
    if (opsOnline()) {
      const res = await opsGetAll(ACCESS)
      if (!res) {
        const requests = filterAccessRequests(mockAdapter.stores['fileroom_access_requests'] || [], params)
        return createSuccessResponse(requests, { total: requests.length })
      }
      if (!res.success) return res
      const requests = filterAccessRequests(res.data || [], params)
      return createSuccessResponse(requests, { total: requests.length })
    }

    const requests = filterAccessRequests(mockAdapter.stores['fileroom_access_requests'] || [], params)
    return createSuccessResponse(requests, { total: requests.length })
  },

  async createAccessRequest(requestData = {}) {
    ensureStores()
    const validation = validateRequired(requestData, [
      'fileRefNo',
      'fileName',
      'requestedByName',
      'department',
      'purpose',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const newRequest = {
      id: requestData.id || generateUniqueId('REQ-FLR'),
      fileId: requestData.fileId || generateUniqueId('FILE'),
      fileRefNo: requestData.fileRefNo,
      fileName: requestData.fileName,
      category: requestData.category || 'General Administration',
      confidentiality: requestData.confidentiality || 'Standard / Public',
      requestedById: requestData.requestedById || requestData.staffId || 'EMP-REQ',
      requestedByName: requestData.requestedByName,
      department: requestData.department,
      departmentHeadApprover: requestData.departmentHeadApprover || 'Department Head',
      departmentHeadApprovalStatus: requestData.departmentHeadApprovalStatus || 'Pending Dept Head',
      purpose: requestData.purpose,
      requestDate: requestData.requestDate || new Date().toISOString().split('T')[0],
      status:
        requestData.status ||
        (requestData.departmentHeadApprovalStatus === 'Approved' ? 'Pending Approval' : 'Pending Dept Head'),
      approvalRequired:
        requestData.approvalRequired ||
        (requestData.confidentiality?.includes('MD') ? 'Managing Director' : 'Joint Director'),
      approvedBy: null,
      approvalTimestamp: null,
      isReturnable: requestData.isReturnable || 'Returnable',
      createdAt: new Date().toISOString(),
    }

    if (opsOnline()) {
      const res = await opsCreate(ACCESS, newRequest, () => newRequest.id)
      if (res?.success) {
        await this.logActivity({
          action: 'REQUISITION_RAISED',
          fileRefNo: newRequest.fileRefNo,
          fileName: newRequest.fileName,
          actor: newRequest.requestedByName,
          department: newRequest.department,
          details: `Requisition submitted. Routed to Dept Head: ${newRequest.departmentHeadApprover}.`,
        })
        return res
      }
      if (res && !res.success) return res
    }

    mockAdapter.stores['fileroom_access_requests'].unshift(newRequest)
    mockAdapter.persistStore('fileroom_access_requests')

    await this.logActivity({
      action: 'REQUISITION_RAISED',
      fileRefNo: newRequest.fileRefNo,
      fileName: newRequest.fileName,
      actor: newRequest.requestedByName,
      department: newRequest.department,
      details: `Requisition submitted. Routed to Dept Head: ${newRequest.departmentHeadApprover}.`,
    })
    return createSuccessResponse(newRequest)
  },

  async updateAccessRequest(id, updateData = {}) {
    ensureStores()

    if (opsOnline()) {
      const existing = await opsGetById(ACCESS, id)
      if (existing?.success) {
        const updated = {
          ...existing.data,
          ...updateData,
          id,
          updatedAt: new Date().toISOString(),
        }
        const res = await opsUpsertItem(ACCESS, updated)
        if (res?.success) {
          await this.logActivity({
            action: updated.status === 'Approved' ? 'REQUISITION_APPROVED' : 'REQUISITION_UPDATED',
            fileRefNo: updated.fileRefNo,
            fileName: updated.fileName,
            actor: updateData.approvedBy || 'Authorizing Officer',
            department: updated.department,
            details: `Requisition state updated to ${updated.status}.`,
          })
        }
        return res
      }
      if (existing && !existing.success) return existing
    }

    const requests = mockAdapter.stores['fileroom_access_requests'] || []
    const index = requests.findIndex((r) => String(r.id) === String(id))
    if (index === -1) return createErrorResponse(`Access request ${id} not found.`)

    const updated = {
      ...requests[index],
      ...updateData,
      updatedAt: new Date().toISOString(),
    }
    requests[index] = updated
    mockAdapter.persistStore('fileroom_access_requests')

    await this.logActivity({
      action: updated.status === 'Approved' ? 'REQUISITION_APPROVED' : 'REQUISITION_UPDATED',
      fileRefNo: updated.fileRefNo,
      fileName: updated.fileName,
      actor: updateData.approvedBy || 'Authorizing Officer',
      department: updated.department,
      details: `Requisition state updated to ${updated.status}.`,
    })
    return createSuccessResponse(updated)
  },

  // ==========================================================================
  // 5. ARCHIVAL DISPOSAL WORKFLOW & CERTIFICATES
  // ==========================================================================

  async getDisposals(params = {}) {
    ensureStores()
    if (opsOnline()) {
      const res = await opsGetAll(DISPOSALS)
      if (!res) {
        const disposals = filterDisposals(mockAdapter.stores['fileroom_disposals'] || [], params)
        return createSuccessResponse(disposals, { total: disposals.length })
      }
      if (!res.success) return res
      const disposals = filterDisposals(res.data || [], params)
      return createSuccessResponse(disposals, { total: disposals.length })
    }

    const disposals = filterDisposals(mockAdapter.stores['fileroom_disposals'] || [], params)
    return createSuccessResponse(disposals, { total: disposals.length })
  },

  async scheduleDisposal(disposalData = {}) {
    ensureStores()
    const payload = { ...disposalData }

    const findTargetFile = async () => {
      if (!(payload.fileId || payload.fileRefNo)) return null
      if (opsOnline()) {
        if (payload.fileId) {
          const byId = await opsGetById(REGISTER, payload.fileId)
          if (byId?.success) return byId.data
        }
        const all = await opsGetAll(REGISTER)
        return (all?.data || []).find(
          (f) =>
            (payload.fileId && String(f.id) === String(payload.fileId)) ||
            (payload.fileRefNo && f.fileRefNo === payload.fileRefNo),
        )
      }
      return (mockAdapter.stores['fileroom_files'] || []).find(
        (f) =>
          (payload.fileId && String(f.id) === String(payload.fileId)) ||
          (payload.fileRefNo && f.fileRefNo === payload.fileRefNo),
      )
    }

    const targetFile = await findTargetFile()
    if (targetFile) {
      if (!payload.fileRefNo) payload.fileRefNo = targetFile.fileRefNo
      if (!payload.fileName) payload.fileName = targetFile.fileName
      if (!payload.category) payload.category = targetFile.category
      if (!payload.ownerDepartment) payload.ownerDepartment = targetFile.ownerDepartment
      if (!payload.retentionRule) payload.retentionRule = targetFile.retentionRule
      if (!payload.fileId) payload.fileId = targetFile.id

      if (
        targetFile.currentLocationStatus === 'Disposed / Destroyed' ||
        targetFile.currentLocationStatus === 'Digitally Archived'
      ) {
        return createErrorResponse(
          `File ${targetFile.fileRefNo} is already disposed (Status: ${targetFile.currentLocationStatus}).`,
        )
      }
      if (targetFile.retentionRule === 'Permanent Archival') {
        const isMdAuthorized =
          payload.authorizedBy && /Managing Director|MD|Dr\. V\. Thirunavukkarasu/i.test(payload.authorizedBy)
        if (!isMdAuthorized && !payload.permanentOverrideAuthorized) {
          return createErrorResponse(
            'Disposal of Permanent Archival records requires explicit Managing Director authorization.',
          )
        }
      }
    }

    const validation = validateRequired(payload, [
      'fileRefNo',
      'fileName',
      'disposalMethod',
      'authorizedBy',
      'boardResolutionNo',
    ])
    if (!validation.valid) return createErrorResponse(validation.errors)

    const certYear = new Date().getFullYear()
    const disposalId = generateUniqueId('DISP')
    const certSuffix = disposalId.split('-').pop() || String(Date.now()).slice(-3)
    const newDisposal = {
      id: disposalId,
      fileId: payload.fileId || generateUniqueId('FILE-DISP'),
      fileRefNo: payload.fileRefNo,
      fileName: payload.fileName,
      category: payload.category || 'General Administrative Records',
      ownerDepartment: payload.ownerDepartment || 'General Administration',
      retentionRule: payload.retentionRule || 'Archival Period Expired',
      disposalMethod: payload.disposalMethod,
      scheduledDate: payload.scheduledDate || new Date().toISOString().split('T')[0],
      disposalDate: payload.disposalDate || new Date().toISOString().split('T')[0],
      boardResolutionNo: payload.boardResolutionNo,
      authorizedBy: payload.authorizedBy,
      witnesses: payload.witnesses || 'K. Rajendran (Custodian)',
      certificateNumber: `CERT-DISP-${certYear}-${certSuffix}`,
      status: payload.status || 'Completed',
      remarks: payload.remarks || 'Archival disposal executed according to statutory retention schedule.',
      createdAt: new Date().toISOString(),
    }

    const applyFileStatus = async () => {
      const status =
        newDisposal.disposalMethod === 'Digital Archival Only'
          ? 'Digitally Archived'
          : 'Disposed / Destroyed'
      if (opsOnline()) {
        if (targetFile) {
          await opsUpsertItem(REGISTER, {
            ...targetFile,
            currentLocationStatus: status,
            lastMovementDate: newDisposal.disposalDate,
            updatedAt: new Date().toISOString(),
          })
        }
        return
      }
      const files = mockAdapter.stores['fileroom_files'] || []
      const file = files.find(
        (f) => String(f.id) === String(newDisposal.fileId) || f.fileRefNo === newDisposal.fileRefNo,
      )
      if (file) {
        file.currentLocationStatus = status
        file.lastMovementDate = newDisposal.disposalDate
        mockAdapter.persistStore('fileroom_files')
      }
    }

    if (opsOnline()) {
      const res = await opsCreate(DISPOSALS, newDisposal, () => newDisposal.id)
      if (res?.success) {
        await applyFileStatus()
        await this.logActivity({
          action: 'DISPOSAL_CERTIFIED',
          fileRefNo: newDisposal.fileRefNo,
          fileName: newDisposal.fileName,
          actor: newDisposal.authorizedBy,
          department: newDisposal.ownerDepartment,
          details: `Disposal Certificate ${newDisposal.certificateNumber} generated via ${newDisposal.disposalMethod}. Resolution: ${newDisposal.boardResolutionNo}.`,
        })
        return res
      }
      if (res && !res.success) return res
    }

    mockAdapter.stores['fileroom_disposals'].unshift(newDisposal)
    mockAdapter.persistStore('fileroom_disposals')
    await applyFileStatus()

    await this.logActivity({
      action: 'DISPOSAL_CERTIFIED',
      fileRefNo: newDisposal.fileRefNo,
      fileName: newDisposal.fileName,
      actor: newDisposal.authorizedBy,
      department: newDisposal.ownerDepartment,
      details: `Disposal Certificate ${newDisposal.certificateNumber} generated via ${newDisposal.disposalMethod}. Resolution: ${newDisposal.boardResolutionNo}.`,
    })
    return createSuccessResponse(newDisposal)
  },

  async getDisposalCertificate(disposalId) {
    ensureStores()
    if (opsOnline()) {
      const byId = await opsGetById(DISPOSALS, disposalId)
      if (byId?.success) return byId
      const all = await opsGetAll(DISPOSALS)
      if (all?.success) {
        const item = (all.data || []).find(
          (d) => String(d.id) === String(disposalId) || d.certificateNumber === disposalId,
        )
        if (item) return createSuccessResponse(item)
      }
      if (byId && !byId.success && byId.error !== 'Record not found') return byId
    }

    const disposals = mockAdapter.stores['fileroom_disposals'] || []
    const item = disposals.find(
      (d) => String(d.id) === String(disposalId) || d.certificateNumber === disposalId,
    )
    if (!item) return createErrorResponse(`Disposal certificate ${disposalId} not found.`)
    return createSuccessResponse(item)
  },

  // ==========================================================================
  // 6. ACTIVITIES & AUDIT REPORTING
  // ==========================================================================

  async getActivities(params = {}) {
    ensureStores()
    if (opsOnline()) {
      const res = await opsGetAll(ACTIVITIES)
      if (!res) {
        const activities = filterActivities(mockAdapter.stores['fileroom_activities'] || [], params)
        return createSuccessResponse(activities, { total: activities.length })
      }
      if (!res.success) return res
      const activities = filterActivities(res.data || [], params)
      return createSuccessResponse(activities, { total: activities.length })
    }

    const activities = filterActivities(mockAdapter.stores['fileroom_activities'] || [], params)
    return createSuccessResponse(activities, { total: activities.length })
  },

  async logActivity(activityData = {}) {
    const newActivity = {
      id: generateUniqueId('ACT-FLR'),
      timestamp: new Date().toISOString(),
      action: activityData.action || 'FILE_OPERATION',
      fileRefNo: activityData.fileRefNo || 'GENERAL',
      fileName: activityData.fileName || 'Archive Record',
      actor: activityData.actor || 'Custodian',
      department: activityData.department || 'Administration',
      details: activityData.details || '',
    }

    if (opsOnline()) {
      await opsCreate(ACTIVITIES, newActivity, () => newActivity.id)
      return newActivity
    }

    ensureStores()
    if (mockAdapter.stores['fileroom_activities']) {
      mockAdapter.stores['fileroom_activities'].unshift(newActivity)
      mockAdapter.persistStore('fileroom_activities')
    }
    return newActivity
  },

  // ==========================================================================
  // 7. DASHBOARD STATS
  // ==========================================================================

  async getFileRoomStats() {
    ensureStores()
    const [filesRes, outwardRes, disposalsRes] = await Promise.all([
      this.getFiles(),
      this.getOutwardRegister(),
      this.getDisposals(),
    ])

    const files = filesRes.data || []
    const outward = outwardRes.data || []
    const disposals = disposalsRes.data || []

    return createSuccessResponse({
      totalFiles: files.length,
      availableFiles: files.filter((f) => f.currentLocationStatus === 'In File Room').length,
      checkedOutFiles: files.filter((f) => f.currentLocationStatus === 'Checked Out / Issued').length,
      strictlyConfidentialCount: files.filter(
        (f) =>
          f.confidentiality === CONFIDENTIALITY_TIERS.STRICTLY_CONFIDENTIAL ||
          String(f.confidentiality || '').includes('Strictly Confidential'),
      ).length,
      overdueCount: outward.filter((o) => o.status === 'Overdue').length,
      totalDisposals: disposals.length,
    })
  },
}
