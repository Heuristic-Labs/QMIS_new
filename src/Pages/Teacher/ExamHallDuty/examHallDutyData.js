export {
    DEFAULT_EXAM_HALL_DUTIES,
    EXAM_HALL_DUTIES_UPDATED_EVENT,
    addExamHallDuty,
    clearExamHallDutiesMemory,
    filterExamHallDuties,
    getDutySubjectOptions,
    getExamHallDuties,
    getExamHallDutyById,
    hydrateExamHallDutiesFromApi,
    saveExamHallDuties,
} from '../../../Common/ExamHallDuty/examHallDutyData'

/** @deprecated empty — duties load from /api/v1/academics/exam-hall-duties */
export const EXAM_HALL_DUTY_LIST = []
export const SUBJECTS = []
