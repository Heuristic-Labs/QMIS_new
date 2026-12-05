import React, { useMemo } from 'react'
import { X } from 'lucide-react'
import ExamTimeTable from './ExamTimeTable'
import { buildExamGridFromTimelines } from '../../../Principal/ExaminationTimetable/examinationTimetableData'

const TimeTableModal = ({ open, onClose, record }) => {
    const gridProps = useMemo(
        () => (record ? buildExamGridFromTimelines(record.timelines) : null),
        [record],
    )

    if (!open || !record) return null

    const hasRows = Array.isArray(record.timelines) && record.timelines.some(
        (row) => row && row.day && row.subject && row.startTime && row.endTime,
    )

    return (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4'>
            <div className='absolute inset-0 bg-black/40' onClick={onClose} />
            <div className='relative z-10 w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-xl bg-white shadow-lg p-5 py-4'>
                <div className='flex justify-between items-center mb-4 gap-3'>
                    <div>
                        <h3 className='text-xl font-medium text-[#1E1E1E]'>
                            {record.examName || 'Exam'} — Timetable
                        </h3>
                        <p className='text-sm text-[#667085] mt-0.5'>
                            {record.classSection || record.className || '—'}
                            {record.startDate ? ` · ${record.startDate}` : ''}
                            {record.endDate ? ` – ${record.endDate}` : ''}
                        </p>
                    </div>
                    <button type='button' onClick={onClose} className='hover:text-red-500 cursor-pointer'>
                        <X />
                    </button>
                </div>

                {!hasRows ? (
                    <p className='text-sm text-[#667085] py-8 text-center'>
                        No subject timelines were submitted with this exam schedule.
                    </p>
                ) : (
                    <ExamTimeTable
                        days={gridProps.days}
                        timeSlots={gridProps.timeSlots}
                        schedule={gridProps.schedule}
                    />
                )}
            </div>
        </div>
    )
}

export default TimeTableModal
