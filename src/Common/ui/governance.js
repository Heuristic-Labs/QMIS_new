export const ADMISSION_STAGES = [
    {
        key: 'admission',
        label: 'Admission',
        description: 'Intake, class and academic batch',
        requiredFields: ['admissionDate', 'className', 'registrationFees'],
    },
    {
        key: 'student',
        label: 'Student',
        description: 'Identity and contact information',
        requiredFields: ['firstName', 'mobileNumber'],
    },
    {
        key: 'transport',
        label: 'Transport',
        description: 'Travel mode, route and stop',
        requiredFields: ['modeOfTransport'],
    },
    {
        key: 'parents',
        label: 'Parents',
        description: 'Guardian identity and contact',
        requiredFields: ['fatherName', 'motherName', 'parentMobileNumber'],
    },
    {
        key: 'account',
        label: 'Account',
        description: 'Guardian portal access',
        requiredFields: ['parentAccountEmail'],
    },
    {
        key: 'fees',
        label: 'Fees',
        description: 'Fee group and collection plan',
        requiredFields: ['feesGroup'],
    },
]

const hasValue = (value) => {
    if (value instanceof Date) return !Number.isNaN(value.getTime())
    return value !== null && value !== undefined && String(value).trim() !== ''
}

/** Error text for a registration fee that is blank or not above zero; '' when valid. */
export const registrationFeeError = (value) => {
    const raw = String(value ?? '').trim()
    if (!raw) return 'Registration fee is required.'
    const amount = raw.replace(/[₹,\s]/g, '')
    if (!/^(\d+(\.\d*)?|\.\d+)$/.test(amount) || !(Number(amount) > 0)) {
        return 'Registration fee must be an amount greater than 0.'
    }
    return ''
}

export const feesGroupError = (value) => {
    const groups = String(value ?? '')
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part && !part.startsWith('RegFeeStatus:'))
    return groups.length ? '' : 'Fees group is required.'
}

const fieldErrors = { registrationFees: registrationFeeError, feesGroup: feesGroupError }

export const isAdmissionStageComplete = (form, stage) =>
    stage.requiredFields.every((field) => (
        fieldErrors[field] ? !fieldErrors[field](form?.[field]) : hasValue(form?.[field])
    ))

export const getAdmissionStageProgress = (form = {}) => {
    const stages = ADMISSION_STAGES.map((stage) => ({
        ...stage,
        complete: isAdmissionStageComplete(form, stage),
    }))
    const completed = stages.filter((stage) => stage.complete).length
    const firstIncomplete = stages.find((stage) => !stage.complete)

    return {
        stages,
        completed,
        total: stages.length,
        currentStage: firstIncomplete?.key ?? stages.at(-1)?.key ?? '',
        percent: stages.length ? Math.round((completed / stages.length) * 100) : 0,
    }
}

export const summarizePermissionChanges = (previous = {}, next = {}, modules = []) => {
    const mutableModules = modules.filter((module) => !module.alwaysOn)
    const granted = []
    const revoked = []

    mutableModules.forEach((module) => {
        const hadAccess = Boolean(previous[module.key])
        const willHaveAccess = Boolean(next[module.key])
        if (!hadAccess && willHaveAccess) granted.push(module.label)
        if (hadAccess && !willHaveAccess) revoked.push(module.label)
    })

    return {
        granted,
        revoked,
        changedCount: granted.length + revoked.length,
        unchangedCount: mutableModules.length - granted.length - revoked.length,
    }
}
