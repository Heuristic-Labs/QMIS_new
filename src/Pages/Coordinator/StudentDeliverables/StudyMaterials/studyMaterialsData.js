/**
 * Coordinator shares the Teacher Study Materials store (academics/study-materials).
 */
export {
    CLASSES,
    SECTIONS,
    SUBJECTS,
    STUDY_MATERIALS_UPDATED_EVENT,
    addStudyMaterial,
    clearStudyMaterialsMemory,
    filterStudyMaterials,
    getStudyMaterialById,
    getStudyMaterials,
    hydrateStudyMaterialsFromApi,
    saveStudyMaterials,
} from '../../../Teacher/StudentDeliverables/StudyMaterials/studyMaterialsData'

export const DEFAULT_ROUTE_BASE = '/coordinator/student-deliverables/study-materials'
export const ACADEMICS_ROUTE_BASE = '/coordinator/academics/study-materials'
