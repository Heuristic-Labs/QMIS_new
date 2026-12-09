import React from 'react'
import MarkEntryPage from '../../../../Common/MarkEntryApproval/MarkEntryPage'
import ServerMarksWorkspace from '../../../../Common/MarkEntryApproval/ServerMarksWorkspace'
import { canUseExamsApi } from '../../../../services/examsApi'

const MarkEntry = () => (
    canUseExamsApi()
        ? <ServerMarksWorkspace mode='entry' role='coordinator' />
        : <MarkEntryPage submittedByRole='Coordinator' />
)

export default MarkEntry
