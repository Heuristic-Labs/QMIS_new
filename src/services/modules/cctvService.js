/**
 * CCTV domain service — prefers campus ops collections when signed in;
 * falls back to legacy mock apiClient only when ops API is offline.
 *
 * Ops mapping:
 *   security-cameras (item upsert) → cameras
 *   cctv-camera-status → daily checks
 *   cctv-footage-requests → footage requisitions
 *   cctv-issues / cctv-teachers-late / cctv-pa-announcements /
 *   cctv-gps-halts / cctv-bus-last-drops / cctv-bus-cameras
 */
import { apiClient } from '../api/apiClient.js'
import { generateUniqueId, validateRequired, CCTV_CAMERA_STATUS } from '../models/index.js'
import { createErrorResponse, createSuccessResponse } from '../api/responseEnvelope.js'
import {
    opsOnline,
    opsGetAll,
    opsGetById,
    opsUpsertItem,
    opsCreate,
    opsDelete,
    filterParams,
} from '../opsCollectionCrud.js'

const CAMERAS = 'security-cameras'
const CHECKS = 'cctv-camera-status'
const REQUESTS = 'cctv-footage-requests'
const ISSUES = 'cctv-issues'
const TEACHERS_LATE = 'cctv-teachers-late'
const PA = 'cctv-pa-announcements'
const GPS = 'cctv-gps-halts'
const LAST_DROP = 'cctv-bus-last-drops'
const BUS_CAM = 'cctv-bus-cameras'
const RETENTION = 'cctv-retention-logs'

const toCamera = (row) => {
    if (!row) return row
    return {
        ...row,
        zone: row.zone || row.location || '',
        location: row.location || row.zone || '',
        currentStatus: row.currentStatus || row.status || CCTV_CAMERA_STATUS.ONLINE,
        status: row.status || row.currentStatus || CCTV_CAMERA_STATUS.ONLINE,
    }
}

const fromCamera = (data) => ({
    ...data,
    location: data.location || data.zone || '',
    zone: data.zone || data.location || '',
    status: data.status || data.currentStatus || CCTV_CAMERA_STATUS.ONLINE,
    currentStatus: data.currentStatus || data.status || CCTV_CAMERA_STATUS.ONLINE,
})

async function listCollection(collection, params, mockPath) {
    if (opsOnline()) {
        const res = await opsGetAll(collection)
        if (!res) return apiClient.get(mockPath, { params })
        if (!res.success) return res
        const rows = filterParams(res.data || [], params).map(
            collection === CAMERAS ? toCamera : (r) => r,
        )
        return createSuccessResponse(rows)
    }
    return apiClient.get(mockPath, { params })
}

export const cctvService = {
    async getCameras(params = {}) {
        return listCollection(CAMERAS, params, '/api/v1/cctv/cameras')
    },

    async getCameraById(id) {
        if (opsOnline()) {
            const res = await opsGetById(CAMERAS, id)
            if (!res) return apiClient.get(`/api/v1/cctv/cameras/${id}`)
            if (!res.success) return res
            return createSuccessResponse(toCamera(res.data))
        }
        return apiClient.get(`/api/v1/cctv/cameras/${id}`)
    },

    async createCamera(data = {}) {
        const validation = validateRequired(data, ['name', 'zone', 'ipAddress', 'nvrChannel'])
        if (!validation.valid) return createErrorResponse(validation.errors)
        const payload = fromCamera({
            ...data,
            currentStatus: data.currentStatus || CCTV_CAMERA_STATUS.ONLINE,
            storageRetentionDays: Number(data.storageRetentionDays) || 45,
            lastDailyCheck: new Date().toISOString(),
            id: data.id || generateUniqueId('CAM'),
        })
        if (opsOnline()) {
            const res = await opsCreate(CAMERAS, payload, () => payload.id)
            if (res) return res.success ? createSuccessResponse(toCamera(res.data)) : res
        }
        return apiClient.post('/api/v1/cctv/cameras', payload)
    },

    async updateCamera(id, data = {}) {
        if (opsOnline()) {
            const existing = await opsGetById(CAMERAS, id)
            if (existing?.success) {
                const merged = fromCamera({ ...existing.data, ...data, id })
                const res = await opsUpsertItem(CAMERAS, merged)
                return res?.success ? createSuccessResponse(toCamera(res.data)) : res
            }
        }
        return apiClient.put(`/api/v1/cctv/cameras/${id}`, data)
    },

    async deleteCamera(id) {
        if (opsOnline()) {
            const res = await opsDelete(CAMERAS, id)
            if (res) return res
        }
        return apiClient.delete(`/api/v1/cctv/cameras/${id}`)
    },

    async getDailyChecks(params = {}) {
        return listCollection(CHECKS, params, '/api/v1/cctv/checks')
    },

    async getDailyCheckById(id) {
        if (opsOnline()) {
            const res = await opsGetById(CHECKS, id)
            if (res) return res
        }
        return apiClient.get(`/api/v1/cctv/checks/${id}`)
    },

    async updateDailyCheck(id, data = {}) {
        if (opsOnline()) {
            const existing = await opsGetById(CHECKS, id)
            if (existing?.success) {
                return opsUpsertItem(CHECKS, { ...existing.data, ...data, id })
            }
        }
        return apiClient.put(`/api/v1/cctv/checks/${id}`, data)
    },

    async resolveCheckAnomaly(checkId, anomalyIndex, resolutionData = {}) {
        const checkRes = await this.getDailyCheckById(checkId)
        if (!checkRes.success || !checkRes.data) return checkRes
        const check = checkRes.data
        const anomalies = check.findingsAndAnomalies || []
        if (anomalyIndex >= 0 && anomalyIndex < anomalies.length) {
            anomalies[anomalyIndex] = {
                ...anomalies[anomalyIndex],
                rectifiedDate: resolutionData.rectifiedDate || new Date().toISOString().split('T')[0],
                rectifiedTime: resolutionData.rectifiedTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                rectifiedBy: resolutionData.rectifiedBy || 'Camera Room',
                resolutionNotes: resolutionData.resolutionNotes || 'Defect resolved.',
                isRectified: true,
            }
        }
        const allRectified = anomalies.every((a) => a.isRectified)
        if (allRectified) check.status = 'Completed'
        check.findingsAndAnomalies = anomalies
        return this.updateDailyCheck(checkId, check)
    },

    async logDailyCheck(checkData = {}) {
        const validation = validateRequired(checkData, ['checkDate', 'shift', 'inspectorId', 'inspectorName'])
        if (!validation.valid) return createErrorResponse(validation.errors)
        const payload = {
            ...checkData,
            id: checkData.id || generateUniqueId('CHK-CCTV'),
            findingsAndAnomalies: checkData.findingsAndAnomalies || [],
            status: checkData.findingsAndAnomalies?.length > 0 ? 'Requires Immediate Attention' : 'Completed',
        }
        if (opsOnline()) {
            const res = await opsCreate(CHECKS, payload, () => payload.id)
            if (res) return res
        }
        return apiClient.post('/api/v1/cctv/checks', payload)
    },

    async getFootageRequests(params = {}) {
        return listCollection(REQUESTS, params, '/api/v1/cctv/requests')
    },

    async getFootageRequestById(id) {
        if (opsOnline()) {
            const res = await opsGetById(REQUESTS, id)
            if (res) return res
        }
        return apiClient.get(`/api/v1/cctv/requests/${id}`)
    },

    async createFootageRequest(data = {}) {
        const validation = validateRequired(data, [
            'incidentDate', 'timeWindowStart', 'timeWindowEnd', 'cameraIds', 'requesterId', 'requesterName', 'justificationText',
        ])
        if (!validation.valid) return createErrorResponse(validation.errors)
        const isSensitive = Boolean(data.isSensitive)
        const payload = {
            ...data,
            id: data.id || generateUniqueId('CFR'),
            isSensitive,
            approvalChain: {
                deptHead: { approvedBy: null, status: 'Pending', timestamp: null, remarks: '' },
                jointDirector: { approvedBy: null, status: 'Pending', timestamp: null, remarks: '' },
                managingDirector: { approvedBy: null, status: isSensitive ? 'Pending' : 'Not Required', timestamp: null, remarks: '' },
            },
            currentApprovalTier: 'Dept Head',
            clipDelivery: null,
            auditLog: [{
                timestamp: new Date().toISOString(),
                action: 'REQUEST_SUBMITTED',
                actorId: data.requesterId,
                actorName: data.requesterName,
                notes: data.justificationText,
            }],
        }
        if (opsOnline()) {
            const res = await opsCreate(REQUESTS, payload, () => payload.id)
            if (res) return res
        }
        return apiClient.post('/api/v1/cctv/requests', payload)
    },

    async processApprovalTier(requestId, approvalData = {}) {
        if (!opsOnline()) {
            return apiClient.post(`/api/v1/cctv/requests/${requestId}/approve-tier`, approvalData)
        }
        const reqRes = await this.getFootageRequestById(requestId)
        if (!reqRes.success || !reqRes.data) return reqRes
        const request = { ...reqRes.data }
        const chain = request.approvalChain || {}
        const decision = approvalData.decision || approvalData.status || 'Approved'
        const tier = approvalData.tier || request.currentApprovalTier
        const stamp = {
            approvedBy: approvalData.approverName || approvalData.approvedBy || 'Approver',
            status: decision,
            timestamp: new Date().toISOString(),
            remarks: approvalData.remarks || '',
        }
        if (tier === 'Dept Head' || tier === 'deptHead') {
            chain.deptHead = stamp
            request.currentApprovalTier = decision === 'Approved' ? 'Joint Director' : 'Rejected'
        } else if (tier === 'Joint Director' || tier === 'jointDirector') {
            chain.jointDirector = stamp
            if (decision !== 'Approved') request.currentApprovalTier = 'Rejected'
            else request.currentApprovalTier = request.isSensitive ? 'Managing Director' : 'Approved'
        } else {
            chain.managingDirector = stamp
            request.currentApprovalTier = decision === 'Approved' ? 'Approved' : 'Rejected'
        }
        request.approvalChain = chain
        request.auditLog = [...(request.auditLog || []), {
            timestamp: new Date().toISOString(),
            action: `TIER_${String(decision).toUpperCase()}`,
            actorName: stamp.approvedBy,
            notes: stamp.remarks,
        }]
        return opsUpsertItem(REQUESTS, request)
    },

    async deliverClip(requestId, deliveryInfo = {}) {
        const reqRes = await this.getFootageRequestById(requestId)
        if (!reqRes.success || !reqRes.data) return reqRes
        const request = reqRes.data
        if (request.currentApprovalTier !== 'Approved') {
            return createErrorResponse('Cannot deliver clip until all required approval tiers have approved.')
        }
        request.clipDelivery = {
            clipPreparedBy: deliveryInfo.clipPreparedBy || 'Camera Room',
            clipPreparedTimestamp: new Date().toISOString(),
            clipDurationSeconds: Number(deliveryInfo.clipDurationSeconds) || 1800,
            fileSizeBytes: Number(deliveryInfo.fileSizeBytes) || 350000000,
            watermarkText: `${request.requesterId} / ${request.id} / CONFIDENTIAL`,
            streamingUrl:
                deliveryInfo.streamingUrl
                || `https://cctv.local/stream/${encodeURIComponent(String(requestId))}.mp4`,
            downloadExpiryDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
            retentionLockUntil: deliveryInfo.retentionLockUntil || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        }
        request.auditLog = [...(request.auditLog || []), {
            timestamp: new Date().toISOString(),
            action: 'CLIP_DELIVERED',
            actorName: request.clipDelivery.clipPreparedBy,
        }]
        if (opsOnline()) return opsUpsertItem(REQUESTS, request)
        return apiClient.put(`/api/v1/cctv/requests/${requestId}`, request)
    },

    async logAccessDownload(requestId, { userId, userName, action = 'VIEW' } = {}) {
        const reqRes = await this.getFootageRequestById(requestId)
        if (!reqRes.success || !reqRes.data) return reqRes
        const request = reqRes.data
        request.auditLog = [...(request.auditLog || []), {
            timestamp: new Date().toISOString(),
            action: String(action).toUpperCase(),
            actorId: userId,
            actorName: userName,
        }]
        if (opsOnline()) return opsUpsertItem(REQUESTS, request)
        return apiClient.put(`/api/v1/cctv/requests/${requestId}`, request)
    },

    async getTeachersLateReports(params = {}) {
        return listCollection(TEACHERS_LATE, params, '/api/v1/cctv/teachers-late')
    },

    async createTeachersLateReport(data = {}) {
        const validation = validateRequired(data, ['teacherName', 'shiftInTime', 'actualArrivalTime'])
        if (!validation.valid) return createErrorResponse(validation.errors)
        const payload = {
            ...data,
            id: data.id || generateUniqueId('TL'),
            date: data.date || new Date().toISOString().split('T')[0],
            lateMinutes: Number(data.lateMinutes) || 15,
            gateNo: data.gateNo || 'Gate 1 (Main Entrance)',
            cameraId: data.cameraId || 'CAM-01',
            status: data.status || 'Logged',
            createdAt: new Date().toISOString(),
        }
        if (opsOnline()) {
            const res = await opsCreate(TEACHERS_LATE, payload, () => payload.id)
            if (res) return res
        }
        return apiClient.post('/api/v1/cctv/teachers-late', payload)
    },

    async getIssues(params = {}) {
        return listCollection(ISSUES, params, '/api/v1/cctv/issues')
    },

    async getIssueById(id) {
        if (opsOnline()) {
            const res = await opsGetById(ISSUES, id)
            if (res) return res
        }
        return apiClient.get(`/api/v1/cctv/issues/${id}`)
    },

    async createIssue(data = {}) {
        const validation = validateRequired(data, ['zone', 'defectCategory', 'severity'])
        if (!validation.valid) return createErrorResponse(validation.errors)
        const payload = {
            ...data,
            id: data.id || generateUniqueId('ISSUE-CCTV'),
            date: data.date || new Date().toISOString().split('T')[0],
            status: data.status || 'Open',
            reportedBy: data.reportedBy || 'Camera Room',
            createdAt: new Date().toISOString(),
        }
        if (opsOnline()) {
            const res = await opsCreate(ISSUES, payload, () => payload.id)
            if (res) return res
        }
        return apiClient.post('/api/v1/cctv/issues', payload)
    },

    async updateIssue(id, data = {}) {
        if (opsOnline()) {
            const existing = await opsGetById(ISSUES, id)
            if (existing?.success) return opsUpsertItem(ISSUES, { ...existing.data, ...data, id })
        }
        return apiClient.put(`/api/v1/cctv/issues/${id}`, data)
    },

    async resolveIssue(id, resolutionData = {}) {
        const issueRes = await this.getIssueById(id)
        if (!issueRes.success || !issueRes.data) return issueRes
        return this.updateIssue(id, {
            ...issueRes.data,
            ...resolutionData,
            status: 'Rectified',
            rectifiedDate: resolutionData.rectifiedDate || new Date().toISOString().split('T')[0],
            updatedAt: new Date().toISOString(),
        })
    },

    async getPaAnnouncements(params = {}) {
        return listCollection(PA, params, '/api/v1/cctv/pa-announcements')
    },

    async createPaAnnouncement(data = {}) {
        const validation = validateRequired(data, ['category', 'message'])
        if (!validation.valid) return createErrorResponse(validation.errors)
        const payload = {
            ...data,
            id: data.id || generateUniqueId('PA'),
            date: data.date || new Date().toISOString().split('T')[0],
            time: data.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            targetZones: Array.isArray(data.targetZones) && data.targetZones.length ? data.targetZones : ['All Zones (Campus-wide)'],
            isEmergency: Boolean(data.isEmergency),
            createdAt: new Date().toISOString(),
        }
        if (opsOnline()) {
            const res = await opsCreate(PA, payload, () => payload.id)
            if (res) return res
        }
        return apiClient.post('/api/v1/cctv/pa-announcements', payload)
    },

    async getGpsHalts(params = {}) {
        return listCollection(GPS, params, '/api/v1/cctv/gps-halts')
    },

    async createGpsHalt(data = {}) {
        const validation = validateRequired(data, ['busNo', 'haltLocation', 'haltDurationMinutes'])
        if (!validation.valid) return createErrorResponse(validation.errors)
        const payload = {
            ...data,
            id: data.id || generateUniqueId('HALT'),
            date: data.date || new Date().toISOString().split('T')[0],
            haltDurationMinutes: Number(data.haltDurationMinutes) || 5,
            createdAt: new Date().toISOString(),
        }
        if (opsOnline()) {
            const res = await opsCreate(GPS, payload, () => payload.id)
            if (res) return res
        }
        return apiClient.post('/api/v1/cctv/gps-halts', payload)
    },

    async acknowledgeGpsHalt(id, data = {}) {
        if (opsOnline()) {
            const existing = await opsGetById(GPS, id)
            if (existing?.success) return opsUpsertItem(GPS, { ...existing.data, ...data, id, acknowledged: true })
        }
        return apiClient.put(`/api/v1/cctv/gps-halts/${id}`, { ...data, acknowledged: true })
    },

    async getBusLastDrops(params = {}) {
        return listCollection(LAST_DROP, params, '/api/v1/cctv/bus-last-drops')
    },

    async createBusLastDrop(data = {}) {
        const validation = validateRequired(data, ['busNo', 'routeNo', 'driverName'])
        if (!validation.valid) return createErrorResponse(validation.errors)
        const payload = {
            ...data,
            id: data.id || generateUniqueId('BLD'),
            date: data.date || new Date().toISOString().split('T')[0],
            totalStudentsDropped: Number(data.totalStudentsDropped) || 0,
            emptyBusVerified: Boolean(data.emptyBusVerified),
            createdAt: new Date().toISOString(),
        }
        if (opsOnline()) {
            const res = await opsCreate(LAST_DROP, payload, () => payload.id)
            if (res) return res
        }
        return apiClient.post('/api/v1/cctv/bus-last-drops', payload)
    },

    async verifyBusLastDrop(id) {
        if (opsOnline()) {
            const existing = await opsGetById(LAST_DROP, id)
            if (existing?.success) {
                return opsUpsertItem(LAST_DROP, {
                    ...existing.data,
                    id,
                    emptyBusVerified: true,
                    verifiedTimestamp: new Date().toISOString(),
                })
            }
        }
        return apiClient.put(`/api/v1/cctv/bus-last-drops/${id}`, {
            emptyBusVerified: true,
            verifiedTimestamp: new Date().toISOString(),
        })
    },

    async getBusCameraAudits(params = {}) {
        return listCollection(BUS_CAM, params, '/api/v1/cctv/bus-cameras')
    },

    async createBusCameraAudit(data = {}) {
        const validation = validateRequired(data, ['busNo', 'inspectorName'])
        if (!validation.valid) return createErrorResponse(validation.errors)
        const payload = {
            ...data,
            id: data.id || generateUniqueId('BCAM'),
            date: data.date || new Date().toISOString().split('T')[0],
            frontCameraStatus: data.frontCameraStatus || 'Online / Working',
            cabinCameraStatus: data.cabinCameraStatus || 'Online / Working',
            rearCameraStatus: data.rearCameraStatus || 'Online / Working',
            recordingHealth: data.recordingHealth || 'Normal',
            createdAt: new Date().toISOString(),
        }
        if (opsOnline()) {
            const res = await opsCreate(BUS_CAM, payload, () => payload.id)
            if (res) return res
        }
        return apiClient.post('/api/v1/cctv/bus-cameras', payload)
    },

    async getRetentionLogs(params = {}) {
        return listCollection(RETENTION, params, '/api/v1/cctv/retention-logs')
    },

    async saveRetentionLog(data = {}) {
        const payload = { ...data, id: data.id || generateUniqueId('PURGE') }
        if (opsOnline()) {
            const res = await opsUpsertItem(RETENTION, payload)
            if (res) return res
        }
        return createErrorResponse('CCTV retention logs require the campus ops API.')
    },

    async getCctvStats() {
        const [camerasRes, requestsRes] = await Promise.all([
            this.getCameras(),
            this.getFootageRequests(),
        ])
        const cameras = camerasRes.data || []
        const requests = requestsRes.data || []
        return createSuccessResponse({
            totalCameras: cameras.length,
            onlineCameras: cameras.filter((c) => c.currentStatus === CCTV_CAMERA_STATUS.ONLINE || c.status === 'Active' || c.status === 'Online').length,
            offlineCameras: cameras.filter((c) => c.currentStatus === CCTV_CAMERA_STATUS.OFFLINE || c.status === 'Offline').length,
            pendingRequests: requests.filter((r) => r.currentApprovalTier !== 'Approved' && r.currentApprovalTier !== 'Rejected').length,
            totalRequests: requests.length,
        })
    },
}
