import React from 'react'
import ServerMarksWorkspace from '../../../../Common/MarkEntryApproval/ServerMarksWorkspace'
import IntegrationNotice from '../../../../Common/ui/IntegrationNotice'
import { canUseExamsApi } from '../../../../services/examsApi'

const MarkEntry = () => (
    canUseExamsApi()
        ? <ServerMarksWorkspace mode='entry' role='coordinator' />
        : (
            <IntegrationNotice
                state='failed'
                title='Mark entry needs the live exams API'
                description='Sign in with API mode enabled. Marks load from the campus database; an empty list means no batches yet.'
            />
        )
)

export default MarkEntry
