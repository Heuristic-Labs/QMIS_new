import React from 'react'
import MarkApprovalReviewPage from '../../../Common/MarkEntryApproval/MarkApprovalReviewPage'
import MarkEntryReviewTierView from '../../../Common/MarkEntryApproval/MarkEntryReviewTierView'
import { canUseExamsApi } from '../../../services/examsApi'

const PrincipalMarkEntryReview = () => (
    canUseExamsApi()
        ? (
            <MarkApprovalReviewPage
                basePath="/principal/mark-entry-approval"
                role="principal"
            />
        )
        : (
            <MarkEntryReviewTierView
                role="Principal"
                listBasePath="/principal/mark-entry-approval"
                reportCardPath="/principal/student-evaluation/report-cards"
            />
        )
)

export default PrincipalMarkEntryReview
