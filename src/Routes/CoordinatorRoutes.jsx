import AttendanceAndLeaveWorkspace from '../Common/AttendanceAndLeave/AttendanceAndLeaveWorkspace'
import StudentLeaveWorkspace from '../Common/LeaveRequest/StudentLeaveWorkspace'
import { EnterpriseOperationsRoutes } from './EnterpriseOperationsRoutes'
import React from 'react'
import CentralActivitiesWorkspace from '../Common/Activities/CentralActivitiesWorkspace'
import { Route, Routes as ReactRoutes, Navigate } from 'react-router-dom'
import Dashboard from '../Pages/Coordinator/Dashboard/Dashboard'
import MyAttendance from '../Pages/Coordinator/Attendance/MyAttendance'
import ClassTimetableList from '../Pages/Principal/ClassTimetable/ClassTimetableList'
import CreateClassTimetable from '../Pages/Principal/ClassTimetable/CreateClassTimetable'
import CoordinatorGradeBands from '../Pages/Principal/CoordinatorGradeBands/CoordinatorGradeBands'
import PendingPlacementList from '../Pages/Coordinator/StudentPlacement/PendingPlacementList'
import PlaceStudent from '../Pages/Coordinator/StudentPlacement/PlaceStudent'
import PromoteStudents from '../Pages/Coordinator/StudentPlacement/PromoteStudents'
import LiveClassAttendance from '../Pages/Teacher/Attendance/LiveClassAttendance'
import ReportCardsPage from '../Common/ReportCards/ReportCardsPage'
import ExtraClass from '../Pages/Coordinator/ExtraClass/ExtraClass'
import BiometricAttendancePage from '../Common/Attendance/BiometricAttendancePage'
import MyProfilePage from '../Pages/Common/Profile/MyProfilePage'
import LiveAcademicAnalyticsPage from '../Common/Academic/LiveAcademicAnalyticsPage'
import ExamDetailsList from '../Pages/Admin/ExamDetails/ExamDetailsList'
import AddExtraClass from '../Pages/Coordinator/ExtraClass/AddExtraClass'
import ViewExtraClass from '../Pages/Coordinator/ExtraClass/ViewExtraClass'
import OnlineClass from '../Pages/Coordinator/OnlineClass/OnlineClass'
import AddOnlineClass from '../Pages/Coordinator/OnlineClass/AddOnlineClass'
import ViewOnlineClass from '../Pages/Coordinator/OnlineClass/ViewOnlineClass'
import MyLeaveRequests from '../Pages/Coordinator/LeaveRequest/MyLeaveRequests'
import AddLeaveRequest from '../Pages/Coordinator/LeaveRequest/AddLeaveRequest'
import ViewMyLeaveRequest from '../Pages/Coordinator/LeaveRequest/ViewMyLeaveRequest'
import ReceivedLeaveRequests from '../Pages/Coordinator/LeaveRequest/ReceivedLeaveRequests'
import ViewReceivedLeaveRequest from '../Pages/Coordinator/LeaveRequest/ViewReceivedLeaveRequest'
import ParentsList from '../Pages/Coordinator/ParentsList/ParentsList'
import StudentsList from '../Pages/Coordinator/StudentsList/StudentsList'
import ViewStudent from '../Pages/Coordinator/StudentsList/ViewStudent'
import ViewStudentFullDetails from '../Pages/Coordinator/StudentsList/ViewStudentFullDetails'
import BooksBorrowed from '../Pages/Coordinator/BooksBorrowed/BooksBorrowed'
import Notifications from '../Pages/Coordinator/Notifications/Notifications'
import HomeFun from '../Pages/Teacher/StudentDeliverables/HomeFun/HomeFun'
import AddHomeFun from '../Pages/Teacher/StudentDeliverables/HomeFun/AddHomeFun'
import ViewHomeFun from '../Pages/Teacher/StudentDeliverables/HomeFun/ViewHomeFun'
import StudentDeliverablesStudyMaterials from '../Pages/Teacher/StudentDeliverables/StudyMaterials/StudyMaterials'
import AddStudentDeliverablesStudyMaterial from '../Pages/Teacher/StudentDeliverables/StudyMaterials/AddStudyMaterial'
import ViewStudentDeliverablesStudyMaterial from '../Pages/Teacher/StudentDeliverables/StudyMaterials/ViewStudyMaterial'
import SampleQuestions from '../Pages/Teacher/StudentDeliverables/SampleQuestions/SampleQuestions'
import AddSampleQuestion from '../Pages/Teacher/StudentDeliverables/SampleQuestions/AddSampleQuestion'
import ViewSampleQuestion from '../Pages/Teacher/StudentDeliverables/SampleQuestions/ViewSampleQuestion'
import UnitTests from '../Pages/Coordinator/UnitTests/UnitTests'
import AddUnitTest from '../Pages/Coordinator/UnitTests/AddUnitTest'
import ViewUnitTest from '../Pages/Coordinator/UnitTests/ViewUnitTest'
import Syllabus from '../Pages/Coordinator/Syllabus/Syllabus'
import AddSyllabus from '../Pages/Coordinator/Syllabus/AddSyllabus'
import EscalationList from '../Pages/Coordinator/EscalationManagement/EscalationList'
import AddEscalation from '../Pages/Coordinator/EscalationManagement/AddEscalation'
import ViewEscalation from '../Pages/Coordinator/EscalationManagement/ViewEscalation'
import CommunicationInbox from '../Pages/Coordinator/Communication/Inbox'
import RedirectLegacyDirectMessages from '../Common/Communication/RedirectLegacyDirectMessages'
import AcademicCalendar from '../Pages/Coordinator/AcademicCalendar/AcademicCalendar'
import SubmitLessonPlan from '../Pages/Coordinator/LessonPlanApproval/SubmitLessonPlan'
import AddLessonPlan from '../Pages/Coordinator/LessonPlanApproval/AddLessonPlan'
import MyLessonPlan from '../Pages/Coordinator/LessonPlanApproval/MyLessonPlan'
import LessonPlanReview from '../Pages/Coordinator/LessonPlanReview/LessonPlanReview'
import LessonPlanGroupDetail from '../Common/LessonPlanApproval/Components/LessonPlanGroupDetail'
import AnnouncementList from '../Pages/Coordinator/Announcement/AnnouncementList'
import ViewAnnouncement from '../Pages/Coordinator/Announcement/ViewAnnouncement'
import MarkEntry from '../Pages/Coordinator/StudentEvaluation/MarkEntry/MarkEntry'
import CoordinatorMarkEntryApproval from '../Pages/Coordinator/StudentEvaluation/MarkEntryApproval/CoordinatorMarkEntryApproval'
import CoordinatorMarkEntryReview from '../Pages/Coordinator/StudentEvaluation/MarkEntryApproval/CoordinatorMarkEntryReview'
import ExaminationTimetableList from '../Pages/Principal/ExaminationTimetable/ExaminationTimetableList'
import ExamHallDuty from '../Pages/Coordinator/ExamHallDuty/ExamHallDuty'
import CreateExaminationTimetable from '../Pages/Principal/ExaminationTimetable/CreateExaminationTimetable'
import EnterpriseRecognitionPage from '../Common/Recognition/EnterpriseRecognitionPage'
import { TaskManagementRoutes } from '../Common/TaskManagement/TaskManagementRoutes'
import { StudentStarRatingsRoutes } from '../Common/StudentStarRatings/StudentStarRatingsRoutes'

const CoordinatorRoutes = () => {
    return (
        <ReactRoutes>
            <Route path="/coordinator/dashboard" element={<Dashboard />} />
            <Route path="/coordinator/activities" element={<CentralActivitiesWorkspace defaultCategory="all" roleKey="coordinator" />} />
            <Route path="/coordinator/attendance" element={<Navigate to="/coordinator/attendance/my-attendance" replace />} />
            <Route path="/coordinator/attendance-history" element={<Navigate to="/coordinator/attendance/my-attendance" replace />} />
            <Route path="/coordinator/attendance-and-leave" element={<AttendanceAndLeaveWorkspace defaultTab="overview" />} />
            <Route path="/coordinator/attendance/my-attendance" element={<AttendanceAndLeaveWorkspace defaultTab="records" />} />
            <Route path="/coordinator/attendance/class-attendance" element={<LiveClassAttendance />} />
            <Route path="/coordinator/class/class-routine" element={<ClassTimetableList />} />
            <Route path="/coordinator/class/class-timetable" element={<ClassTimetableList />} />
            <Route path="/coordinator/class/create-class-timetable" element={<CreateClassTimetable />} />
            <Route path="/coordinator/class/edit-class-timetable/:id" element={<CreateClassTimetable />} />
            <Route path="/coordinator/class/syllabus" element={<Syllabus />} />
            <Route path="/coordinator/class/syllabus/add" element={<AddSyllabus />} />
            <Route path="/coordinator/class/extra-class" element={<ExtraClass />} />
            <Route path="/coordinator/class/extra-class/add" element={<AddExtraClass />} />
            <Route path="/coordinator/class/extra-class/view/:id" element={<ViewExtraClass />} />
            <Route path="/coordinator/class/online-class" element={<OnlineClass />} />
            <Route path="/coordinator/class/online-class/add" element={<AddOnlineClass />} />
            <Route path="/coordinator/class/online-class/view/:id" element={<ViewOnlineClass />} />
            <Route path="/coordinator/class/leave-request" element={<Navigate to="/coordinator/student-leave" replace />} />
            <Route path="/coordinator/student-leave" element={<StudentLeaveWorkspace canReview title='Student leave requests' description='Review leave applications for students in your grade band.' />} />
            <Route path="/coordinator/leave-request/my-requests" element={<MyLeaveRequests />} />
            <Route path="/coordinator/leave-request/my-requests/add" element={<AddLeaveRequest />} />
            <Route path="/coordinator/leave-request/my-requests/view/:id" element={<ViewMyLeaveRequest />} />
            <Route path="/coordinator/leave-request/received" element={<ReceivedLeaveRequests />} />
            <Route path="/coordinator/leave-request/received/view/:id" element={<ViewReceivedLeaveRequest />} />
            <Route path="/coordinator/student-deliverables/home-fun" element={<HomeFun routeBase="/coordinator/student-deliverables/home-fun" viewMode="coordinator" />} />
            <Route path="/coordinator/student-deliverables/home-fun/add" element={<AddHomeFun routeBase="/coordinator/student-deliverables/home-fun" />} />
            <Route path="/coordinator/student-deliverables/home-fun/view/:id" element={<ViewHomeFun routeBase="/coordinator/student-deliverables/home-fun" />} />
            <Route path="/coordinator/student-deliverables/study-materials" element={<StudentDeliverablesStudyMaterials routeBase="/coordinator/student-deliverables/study-materials" viewMode="coordinator" />} />
            <Route path="/coordinator/student-deliverables/study-materials/add" element={<AddStudentDeliverablesStudyMaterial routeBase="/coordinator/student-deliverables/study-materials" />} />
            <Route path="/coordinator/student-deliverables/study-materials/view/:id" element={<ViewStudentDeliverablesStudyMaterial routeBase="/coordinator/student-deliverables/study-materials" />} />
            <Route path="/coordinator/student-deliverables/sample-questions" element={<SampleQuestions routeBase="/coordinator/student-deliverables/sample-questions" viewMode="coordinator" />} />
            <Route path="/coordinator/student-deliverables/sample-questions/add" element={<AddSampleQuestion routeBase="/coordinator/student-deliverables/sample-questions" />} />
            <Route path="/coordinator/student-deliverables/sample-questions/view/:id" element={<ViewSampleQuestion routeBase="/coordinator/student-deliverables/sample-questions" />} />
            <Route path="/coordinator/student-evaluation/questions-banks" element={<Navigate to="/coordinator/student-deliverables/sample-questions" replace />} />
            <Route path="/coordinator/student-evaluation/questions-banks/add" element={<Navigate to="/coordinator/student-deliverables/sample-questions/add" replace />} />
            <Route path="/coordinator/student-evaluation/questions-banks/view/:id" element={<Navigate to="/coordinator/student-deliverables/sample-questions" replace />} />
            <Route path="/coordinator/unit-tests" element={<UnitTests />} />
            <Route path="/coordinator/unit-tests/add" element={<AddUnitTest />} />
            <Route path="/coordinator/unit-tests/view/:id" element={<ViewUnitTest />} />
            <Route path="/coordinator/student-evaluation/ca-pca" element={<Navigate to="/coordinator/unit-tests" replace />} />
            <Route path="/coordinator/student-evaluation/mark-entry" element={<MarkEntry />} />
            <Route path="/coordinator/student-evaluation/mark-entry-approval" element={<CoordinatorMarkEntryApproval />} />
            <Route path="/coordinator/student-evaluation/mark-entry-approval/review/:contextKey" element={<CoordinatorMarkEntryReview />} />
            <Route path="/coordinator/student-evaluation/exam-schedule" element={<ExaminationTimetableList />} />
            <Route path="/coordinator/student-evaluation/exam-schedule/create" element={<CreateExaminationTimetable />} />
            <Route path="/coordinator/student-evaluation/exam-hall-duty" element={<ExamHallDuty />} />
            <Route path="/coordinator/student-evaluation/report-cards" element={<ReportCardsPage />} />
            <Route path="/coordinator/star-ratings" element={<EnterpriseRecognitionPage view="som" defaultDomain="academic" />} />
            <Route path="/coordinator/user-management/students-list" element={<StudentsList />} />
            <Route path="/coordinator/user-management/students-list/view/:id" element={<ViewStudent />} />
            <Route path="/coordinator/user-management/students-list/view/:id/full" element={<ViewStudentFullDetails />} />
            <Route path="/coordinator/user-management/parents-list" element={<ParentsList />} />
            <Route path="/coordinator/library/books-borrowed" element={<BooksBorrowed />} />
            <Route path="/coordinator/notifications" element={<Notifications />} />
            <Route path="/coordinator/announcement" element={<AnnouncementList />} />
            <Route path="/coordinator/announcement/view/:id" element={<ViewAnnouncement />} />
            <Route path="/coordinator/academic-calendar" element={<AcademicCalendar />} />
            <Route path="/coordinator/lesson-plan-approval" element={<LessonPlanReview />} />
            <Route path="/coordinator/lesson-plan-review" element={<Navigate to="/coordinator/lesson-plan-approval" replace />} />
            <Route path="/coordinator/lesson-plan-approval/add" element={<AddLessonPlan />} />
            <Route path="/coordinator/lesson-plan-approval/group/:teacherName/:subject" element={<LessonPlanGroupDetail />} />
            <Route path="/coordinator/lesson-plan/submissions" element={<SubmitLessonPlan />} />
            <Route path="/coordinator/lesson-plan/my-lesson-plan" element={<MyLessonPlan />} />
            <Route path="/coordinator/lesson-plan/my-lesson-plan/group/:teacherName/:subject" element={<LessonPlanGroupDetail />} />
            <Route path="/coordinator/academic/coordinator-grade-bands" element={<CoordinatorGradeBands />} />
            <Route path="/coordinator/student-placement" element={<PendingPlacementList basePath="/coordinator/student-placement" title="Section assignment" subtitle="Assign enrolled students in your grade band to a section. Roll number is assigned automatically." />} />
            <Route path="/coordinator/student-placement/place/:id" element={<PlaceStudent basePath="/coordinator/student-placement" />} />
            <Route path="/coordinator/student-placement/promote" element={<PromoteStudents basePath="/coordinator/student-placement" />} />
            <Route path="/coordinator/student-allocation" element={<PendingPlacementList basePath="/coordinator/student-placement" title="Section assignment" subtitle="Assign enrolled students in your grade band to a section. Roll number is assigned automatically." />} />
            <Route path="/coordinator/student-allocation/place/:id" element={<PlaceStudent basePath="/coordinator/student-placement" />} />
            <Route path="/coordinator/student-allocation/promote" element={<PromoteStudents basePath="/coordinator/student-placement" />} />
            {TaskManagementRoutes({ basePath: '/coordinator' })}
            {StudentStarRatingsRoutes({ basePath: '/coordinator' })}
            <Route path="/coordinator/communication" element={<Navigate to="/coordinator/communication/inbox" replace />} />
            <Route path="/coordinator/communication/inbox" element={<CommunicationInbox />} />
            <Route path="/coordinator/communication/inbox/:conversationId" element={<CommunicationInbox />} />
            <Route path="/coordinator/communication/direct-messages" element={<RedirectLegacyDirectMessages inboxBase="/coordinator/communication/inbox" />} />
            <Route path="/coordinator/communication/direct-messages/:conversationId" element={<RedirectLegacyDirectMessages inboxBase="/coordinator/communication/inbox" />} />
            <Route path="/coordinator/escalation-management" element={<EscalationList />} />
            <Route path="/coordinator/escalation-management/add-escalation" element={<AddEscalation />} />
            <Route path="/coordinator/escalation-management/view/:id" element={<ViewEscalation />} />
            <Route path="/coordinator/student-evaluation/exam" element={<ExamDetailsList />} />
            <Route path="/coordinator/student-evaluation/analytics" element={<LiveAcademicAnalyticsPage />} />
            <Route path="/coordinator/attendance/biometric" element={<BiometricAttendancePage />} />
            <Route path="/coordinator/my-profile" element={<MyProfilePage />} />
            {/* Enterprise Functional Operations (Stores, Gate Pass, File Room, Ticketing, Monitoring, Lost & Found) */}
            {EnterpriseOperationsRoutes({ basePath: '/coordinator', role: 'coordinator' })}

            <Route path="*" element={<Navigate to="/coordinator/dashboard" replace />} />
        </ReactRoutes>
    )
}

export default CoordinatorRoutes
