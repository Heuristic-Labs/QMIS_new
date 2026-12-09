import AttendanceAndLeaveWorkspace from '../Common/AttendanceAndLeave/AttendanceAndLeaveWorkspace'
import { EnterpriseOperationsRoutes } from './EnterpriseOperationsRoutes'
import React from 'react'
import { Route, Routes as ReactRoutes, Navigate } from 'react-router-dom'
import Dashboard from '../Pages/HousekeepingManager/Dashboard/Dashboard'
import { TaskManagementRoutes } from '../Common/TaskManagement/TaskManagementRoutes'
import Inventory from '../Pages/HousekeepingManager/Inventory/Inventory'
import AddInventory from '../Pages/HousekeepingManager/Inventory/AddInventory'
import ViewInventoryItem from '../Pages/HousekeepingManager/Inventory/ViewInventoryItem'
import RequestsApprovalsList from '../Pages/HousekeepingManager/RequestsApprovals/RequestsApprovalsList'
import AddRequest from '../Pages/HousekeepingManager/RequestsApprovals/AddRequest'
import ViewRequest from '../Pages/HousekeepingManager/RequestsApprovals/ViewRequest'
import Reports from '../Pages/HousekeepingManager/Reports/Reports'
import AnnouncementList from '../Pages/HousekeepingManager/Announcement/AnnouncementList'
import ViewAnnouncement from '../Pages/HousekeepingManager/Announcement/ViewAnnouncement'
import AddAnnouncement from '../Pages/HousekeepingManager/Announcement/AddAnnouncement'
import { HousekeepingDutyPage, MovementTable, SimpleRegister } from '../Common/demoDomain/DemoScreens'
import InventoryRequirement from '../Pages/HousekeepingManager/InventoryRequirement/InventoryRequirement'
import PurchaseWorkflow from '../Pages/HousekeepingManager/PurchaseWorkflow/PurchaseWorkflow'
import EnterpriseRecognitionPage from '../Common/Recognition/EnterpriseRecognitionPage'
import { getMovements } from '../Common/demoDomain/inventory'
import LostFoundRegister from '../Common/demoDomain/LostFoundRegister'
import { RO_SEED, SCHEDULE_SEED } from '../Common/demoDomain/housekeeping'

const HousekeepingManagerRoutes = () => {
    return (
        <ReactRoutes>
            <Route path="/housekeeping-manager/dashboard" element={<Dashboard />} />
            {TaskManagementRoutes({ basePath: '/housekeeping-manager' })}
            <Route path="/housekeeping-manager/inventory" element={<Inventory />} />
            <Route path="/housekeeping-manager/inventory/add-item" element={<AddInventory />} />
            <Route path="/housekeeping-manager/inventory/view-item/:id" element={<ViewInventoryItem />} />
            <Route path="/housekeeping-manager/requests-approvals" element={<RequestsApprovalsList />} />
            <Route path="/housekeeping-manager/requests-approvals/add-request" element={<AddRequest />} />
            <Route path="/housekeeping-manager/requests-approvals/view-request/:id" element={<ViewRequest />} />
            <Route path="/housekeeping-manager/reports" element={<Reports />} />
            <Route path="/housekeeping-manager/broadcast" element={<Navigate to="/housekeeping-manager/announcement" replace />} />
            <Route path="/housekeeping-manager/broadcast/view-broadcast/:id" element={<Navigate to="/housekeeping-manager/announcement" replace />} />
            <Route path="/housekeeping-manager/broadcast/add-broadcast" element={<Navigate to="/housekeeping-manager/announcement/add" replace />} />
            <Route path="/housekeeping-manager/duty-allotment" element={<HousekeepingDutyPage />} />
            <Route path="/housekeeping-manager/schedules" element={<SimpleRegister title="Recurring schedules" description="Daily, weekly, and monthly schedules. Opening the app creates today's occurrence once." storageKey="schoolerp-housekeeping-schedules-v1" seed={SCHEDULE_SEED} idPrefix="SCH-2026-" columns={[{ key: 'name', label: 'Schedule' }, { key: 'frequency', label: 'Frequency' }, { key: 'area', label: 'Area' }, { key: 'staff', label: 'Staff' }, { key: 'status', label: 'Status' }]} fields={[{ key: 'name', label: 'Name', required: true }, { key: 'frequency', label: 'Frequency', type: 'select', options: ['DAILY', 'WEEKLY', 'MONTHLY'] }, { key: 'area', label: 'Area' }, { key: 'staff', label: 'Staff' }, { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Paused'] }]} />} />
            <Route path="/housekeeping-manager/star-of-the-month" element={<EnterpriseRecognitionPage view="som" defaultDomain="non_academic" />} />
            <Route path="/housekeeping-manager/ro-testing" element={<SimpleRegister title="RO Water Testing & Potability Compliance" description="Mandatory periodical water quality inspection log with TDS, pH, turbidity metrics and NABL laboratory certification." storageKey="schoolerp-housekeeping-ro-testing-v1" seed={RO_SEED} idPrefix="RO-2026-" columns={[{ key: 'date', label: 'Date' }, { key: 'location', label: 'RO Unit / Dispenser' }, { key: 'tdsOutflow', label: 'TDS (Drinking)' }, { key: 'phLevel', label: 'pH Level' }, { key: 'result', label: 'Potability' }, { key: 'status', label: 'Compliance' }, { key: 'certificateRef', label: 'Lab Certificate' }]} fields={[{ key: 'date', label: 'Date', type: 'date', required: true }, { key: 'location', label: 'Location / RO Unit', required: true }, { key: 'test', label: 'Test Standard', type: 'text' }, { key: 'tdsInflow', label: 'TDS Inflow (ppm)' }, { key: 'tdsOutflow', label: 'TDS Outflow (ppm)', required: true }, { key: 'phLevel', label: 'pH Level (6.5-8.5)', required: true }, { key: 'turbidity', label: 'Turbidity (NTU)' }, { key: 'result', label: 'Result Summary' }, { key: 'status', label: 'Compliance Status', type: 'select', options: ['Compliant', 'Action Required', 'Follow-up'] }, { key: 'filterDueDate', label: 'Next Filter Replacement Due', type: 'date' }, { key: 'certificateRef', label: 'Lab Certificate Ref / File' }, { key: 'remarks', label: 'Remarks' }, { key: 'recordedBy', label: 'Recorded By' }]} />} />
            <Route path="/housekeeping-manager/lost-found" element={<LostFoundRegister />} />
            <Route path="/housekeeping-manager/lost-and-found" element={<LostFoundRegister />} />
            <Route path="/housekeeping-manager/inventory-requirement" element={<InventoryRequirement />} />
            <Route path="/housekeeping-manager/movements" element={<MovementTable rows={getMovements()} department="Housekeeping" />} />
            <Route path="/housekeeping-manager/purchase-workflow" element={<PurchaseWorkflow />} />
                        <Route path="/housekeeping-manager/attendance-and-leave" element={<AttendanceAndLeaveWorkspace defaultTab="overview" />} />
            {EnterpriseOperationsRoutes({ basePath: '/housekeeping-manager', role: 'housekeepingmanager' })}
            <Route path="*" element={<Navigate to="/housekeeping-manager/dashboard" replace />} />
        </ReactRoutes>
    )
}

export default HousekeepingManagerRoutes
