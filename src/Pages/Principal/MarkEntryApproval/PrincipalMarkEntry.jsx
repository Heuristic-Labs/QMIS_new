import React from 'react'
import MarkEntryPage from '../../../Common/MarkEntryApproval/MarkEntryPage'
import ServerMarksWorkspace from '../../../Common/MarkEntryApproval/ServerMarksWorkspace'
import { canUseExamsApi } from '../../../services/examsApi'

const PrincipalMarkEntry = () => (
    canUseExamsApi()
        ? <ServerMarksWorkspace mode='entry' role='principal' />
        : <MarkEntryPage submittedByRole='Principal' />
)

export default PrincipalMarkEntry
