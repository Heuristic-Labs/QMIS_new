/**
 * Coordinator shares the Teacher Sample Questions store (academics/sample-questions).
 */
export {
    CLASSES,
    SECTIONS,
    SUBJECTS,
    SAMPLE_QUESTIONS_UPDATED_EVENT,
    addSampleQuestion,
    clearSampleQuestionsMemory,
    filterSampleQuestions,
    getSampleQuestionById,
    getSampleQuestions,
    hydrateSampleQuestionsFromApi,
    saveSampleQuestions,
} from '../../../Teacher/StudentDeliverables/SampleQuestions/sampleQuestionsData'

export const ROUTE_BASE = '/coordinator/student-deliverables/sample-questions'
export const DEFAULT_ROUTE_BASE = ROUTE_BASE
