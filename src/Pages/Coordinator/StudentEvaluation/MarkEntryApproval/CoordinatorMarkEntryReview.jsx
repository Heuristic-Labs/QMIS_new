import React from 'react'
import MarkApprovalReviewPage from '../../../../Common/MarkEntryApproval/MarkApprovalReviewPage'
import MarkEntryReviewTierView from '../../../../Common/MarkEntryApproval/MarkEntryReviewTierView'
import { canUseExamsApi } from '../../../../services/examsApi'

const CoordinatorMarkEntryReview = () => (
    canUseExamsApi()
        ? (
            <MarkApprovalReviewPage
                basePath="/coordinator/student-evaluation/mark-entry-approval"
                role="coordinator"
            />
        )
        : (
            <MarkEntryReviewTierView
                role="Coordinator"
                listBasePath="/coordinator/student-evaluation/mark-entry-approval"
                reportCardPath="/coordinator/student-evaluation/report-cards"
            />
        )
)

export default CoordinatorMarkEntryReview
