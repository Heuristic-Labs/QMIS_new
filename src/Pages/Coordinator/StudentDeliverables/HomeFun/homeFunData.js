/**
 * Coordinator shares the Teacher Home Fun store (academics/home-fun).
 * Route base differs so list/add links stay under /coordinator.
 */
export {
    ASSESSMENT_TYPES,
    ASSIGNMENT_STATUSES,
    CLASSES,
    DELIVERABLE_TYPES,
    HOME_FUN_UPDATED_EVENT,
    SECTIONS,
    SUBJECTS,
    addHomeFunItem,
    clearHomeFunMemory,
    filterHomeFunItems,
    formatTotalSubmissions,
    getHomeFunItemById,
    getHomeFunItems,
    getHomeFunSubmissionRecord,
    getRecordAssessmentType,
    hydrateHomeFunFromApi,
    saveHomeFunItems,
    statusBadgeColor,
    typeBadgeColor,
} from '../../../Teacher/StudentDeliverables/HomeFun/homeFunData'

export const DEFAULT_ROUTE_BASE = '/coordinator/student-deliverables/home-fun'
