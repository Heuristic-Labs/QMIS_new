/**
 * Hostel Management Domain Service
 * Handles hostel blocks, rooms, bed occupancy tracking, student enrolment workflow,
 * and automated integration with Central Fee Management.
 */

import { apiClient } from '../api/apiClient.js';
import { validateRequired } from '../models/index.js';
import { createErrorResponse } from '../api/responseEnvelope.js';
import { canUseOpsApi, listOpsCollectionApi, replaceOpsCollectionApi } from '../opsApi.js';

const ok = (data) => ({ success: true, data, meta: null, error: null });

const asList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

export const hostelService = {
  // ==========================================================================
  // 1. HOSTEL BLOCKS & ROOMS
  // ==========================================================================

  async getBlocks(params = {}) {
    if (canUseOpsApi()) return ok([]);
    return apiClient.get('/api/v1/hostel/blocks', { params });
  },

  async getRooms(params = {}) {
    if (canUseOpsApi()) return ok([]);
    return apiClient.get('/api/v1/hostel/rooms', { params });
  },

  async getRoomById(id) {
    return apiClient.get(`/api/v1/hostel/rooms/${id}`);
  },

  // ==========================================================================
  // 2. ENROLMENT WORKFLOW (INTEGRATED WITH CENTRAL FEE MANAGEMENT)
  // ==========================================================================

  async getEnrolments(params = {}) {
    if (canUseOpsApi()) {
      const rows = asList(await listOpsCollectionApi('hostel-assignments'));
      return ok(rows);
    }
    return apiClient.get('/api/v1/hostel/enrolments', { params });
  },

  async getEnrolmentByStudentId(studentId) {
    const res = await this.getEnrolments();
    if (!res.success || !Array.isArray(res.data)) return res;
    const found = res.data.find((e) => e.studentId === studentId && e.status === 'Active');
    return {
      success: true,
      data: found || null,
      meta: null,
      error: found ? null : 'No active hostel enrolment found for student',
    };
  },

  /**
   * Enrols student into hostel, allocates room and bed,
   * and automatically injects pending Hostel Fee invoice in Fee Service.
   */
  async assignHostelBed(studentId, allocationData = {}) {
    const validation = validateRequired(allocationData, [
      'hostelBlockId',
      'roomNumber',
      'bedNumber',
    ]);
    if (!studentId) {
      return createErrorResponse('studentId is required for hostel bed allocation.');
    }
    if (!validation.valid) {
      return createErrorResponse(validation.errors);
    }

    const payload = {
      studentId,
      ...allocationData,
    };

    if (canUseOpsApi()) {
      const rows = asList(await listOpsCollectionApi('hostel-assignments'));
      const record = {
        id: `HST-${Date.now()}`,
        status: 'Active',
        checkInDate: new Date().toISOString().slice(0, 10),
        ...payload,
      };
      await replaceOpsCollectionApi('hostel-assignments', [record, ...rows]);
      const fee = Number(allocationData.feeAmount || allocationData.amount || allocationData.annualHostelFee || 0);
      if (fee > 0) {
        const payments = asList(await listOpsCollectionApi('hostel-payments'));
        const duplicate = payments.some((row) => String(row.studentId) === String(studentId) && String(row.status || '') === 'Due');
        if (!duplicate) {
          await replaceOpsCollectionApi('hostel-payments', [{
            id: `HSP-${Date.now()}`,
            studentId,
            amount: fee,
            status: 'Due',
            assignmentId: record.id,
          }, ...payments]);
        }
      }
      return ok(record);
    }

    return apiClient.post('/api/v1/hostel/enrol', payload);
  },

  /**
   * Vacates a student from their allocated hostel bed.
   */
  async vacateBed(enrolmentId, vacateData = {}) {
    if (canUseOpsApi()) {
      const rows = asList(await listOpsCollectionApi('hostel-assignments'));
      const next = rows.map((row) => (
        String(row.id) === String(enrolmentId)
          ? {
              ...row,
              status: 'Vacated',
              checkOutDate: vacateData.checkOutDate || new Date().toISOString().slice(0, 10),
              vacateRemarks: vacateData.remarks || 'Standard vacation',
            }
          : row
      ));
      await replaceOpsCollectionApi('hostel-assignments', next);
      return ok(next.find((row) => String(row.id) === String(enrolmentId)) || null);
    }
    const enrRes = await apiClient.get(`/api/v1/hostel/enrolments/${enrolmentId}`);
    if (!enrRes.success || !enrRes.data) return enrRes;

    const enrolment = enrRes.data;
    enrolment.status = 'Vacated';
    enrolment.checkOutDate = vacateData.checkOutDate || new Date().toISOString().split('T')[0];
    enrolment.vacateRemarks = vacateData.remarks || 'Standard vacation';

    // Free up bed in room
    const roomsRes = await this.getRooms();
    if (roomsRes.success && Array.isArray(roomsRes.data)) {
      const room = roomsRes.data.find((r) => r.blockId === enrolment.hostelBlockId && r.roomNumber === enrolment.roomNumber);
      if (room) {
        const bed = room.beds.find((b) => b.bedNumber === enrolment.bedNumber);
        if (bed) {
          bed.occupied = false;
          bed.studentId = null;
          bed.studentName = null;
          await apiClient.put(`/api/v1/hostel/rooms/${room.id}`, room);
        }
      }
    }

    return apiClient.put(`/api/v1/hostel/enrolments/${enrolmentId}`, enrolment);
  },

  async getHostelOccupancyStats() {
    const [blocksRes, enrolmentsRes] = await Promise.all([
      this.getBlocks(),
      this.getEnrolments(),
    ]);

    const blocks = blocksRes.data || [];
    const enrolments = enrolmentsRes.data || [];

    const totalBeds = blocks.reduce((acc, b) => acc + (b.totalBeds || 0), 0);
    const occupiedBeds = enrolments.filter((e) => e.status === 'Active').length;
    const availableBeds = Math.max(0, totalBeds - occupiedBeds);
    const occupancyRate = totalBeds > 0 ? Number(((occupiedBeds / totalBeds) * 100).toFixed(1)) : 0;

    return {
      success: true,
      data: {
        totalBlocks: blocks.length,
        totalBeds,
        occupiedBeds,
        availableBeds,
        occupancyRate,
      },
      meta: null,
      error: null,
    };
  },
};
