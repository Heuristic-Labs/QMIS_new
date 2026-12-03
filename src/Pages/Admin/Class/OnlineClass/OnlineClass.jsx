import React, { useCallback } from 'react'
import AdminLiveDataList from '../../Components/AdminLiveDataList'
import { getOnlineClasses, hydrateOnlineClassesFromApi } from '../../../Teacher/OnlineClass/onlineClassData'

const COLUMNS = [
    { key: 'onlineClassId', label: 'ID' },
    { key: 'className', label: 'Class' },
    { key: 'section', label: 'Section' },
    { key: 'subject', label: 'Subject' },
    { key: 'topic', label: 'Topic' },
    { key: 'teacherName', label: 'Teacher' },
    { key: 'date', label: 'Date' },
    { key: 'startTime', label: 'Start' },
    { key: 'endTime', label: 'End' },
    { key: 'meetingPlatform', label: 'Platform' },
    { key: 'status', label: 'Status' },
]

export default function OnlineClass() {
    const loadRows = useCallback(async () => {
        await hydrateOnlineClassesFromApi()
        return getOnlineClasses().map((row) => ({
            ...row,
            teacherName: row.teacherName || row.createdBy || '—',
            meetingPlatform: row.meetingPlatform || '—',
        }))
    }, [])

    return (
        <AdminLiveDataList
            title='Online Class List'
            description='Live online class sessions from the campus academics API.'
            columns={COLUMNS}
            loadRows={loadRows}
            searchKeys={['onlineClassId', 'className', 'section', 'subject', 'topic', 'teacherName']}
        />
    )
}
