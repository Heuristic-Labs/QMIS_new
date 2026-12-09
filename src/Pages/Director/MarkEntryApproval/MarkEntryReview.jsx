import React from 'react'
import MarkApprovalReviewPage from '../../../Common/MarkEntryApproval/MarkApprovalReviewPage'
import MarkEntryReviewTierView from '../../../Common/MarkEntryApproval/MarkEntryReviewTierView'
import { canUseExamsApi } from '../../../services/examsApi'

const MarkEntryReview = () => (
    canUseExamsApi()
        ? (
            <MarkApprovalReviewPage
                basePath="/director/mark-entry-approval"
                role="director"
            />
        )
        : (
            <MarkEntryReviewTierView
                role="Director"
                listBasePath="/director/mark-entry-approval"
                reportCardPath="/director/student-evaluation/report-cards"
            />
        )
)

export default MarkEntryReview
