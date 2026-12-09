import { useState } from 'react'
import { Calendar, Users, ShieldCheck } from 'lucide-react'
import TeacherWeeklyTimetable from './Components/TeacherWeeklyTimetable'
import TimetableChangePanel from '../../../Common/ClassTimetable/TimetableChangePanel'
import {
    COORDINATOR_INFO,
    COORDINATOR_OWN_SCHEDULE,
    SUPERVISED_CLASSES_LIST,
    SUPERVISED_SCHEDULES_BY_CLASS,
} from './classRoutineData'

const ClassRoutine = () => {
    const [activeTab, setActiveTab] = useState('my-schedule')
    const [selectedClassId, setSelectedClassId] = useState('')

    const currentSupervisedClass =
        SUPERVISED_CLASSES_LIST.find((c) => c.id === selectedClassId) || SUPERVISED_CLASSES_LIST[0] || null
    const currentClassSchedule = currentSupervisedClass
        ? SUPERVISED_SCHEDULES_BY_CLASS[currentSupervisedClass.id] || {}
        : {}

    const wingLabel = COORDINATOR_INFO.wing || 'No wing assigned'
    const nameLabel = COORDINATOR_INFO.coordinatorName || 'Coordinator'
    const idLabel = COORDINATOR_INFO.employeeId || '—'

    return (
        <section className='space-y-6'>
            <div className='bg-white rounded-2xl shadow-sm border border-slate-100 p-5'>
                <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
                    <div>
                        <div className='flex items-center gap-2'>
                            <h2 className='text-xl font-bold text-slate-800'>Coordinator Timetable Oversight</h2>
                            <span className='inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200'>
                                <ShieldCheck size={12} />
                                {wingLabel}
                            </span>
                        </div>
                        <p className='text-sm text-slate-500 mt-1'>
                            {activeTab === 'my-schedule'
                                ? `Personal schedule for ${nameLabel} (${idLabel})`
                                : currentSupervisedClass
                                  ? `Supervising timetable for ${currentSupervisedClass.name} (Class Teacher: ${currentSupervisedClass.classTeacher} • Room ${currentSupervisedClass.room} • ${currentSupervisedClass.totalStudents} Students)`
                                  : 'No supervised classes loaded from the timetable / allocation API yet.'}
                        </p>
                    </div>

                    <div className='flex items-center gap-2 p-1.5 bg-slate-100 rounded-xl self-start md:self-auto'>
                        <button
                            type='button'
                            onClick={() => setActiveTab('my-schedule')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                                activeTab === 'my-schedule'
                                    ? 'bg-white text-[#515DEF] shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <Calendar size={16} />
                            My Timetable
                        </button>
                        <button
                            type='button'
                            onClick={() => setActiveTab('supervised-classes')}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                                activeTab === 'supervised-classes'
                                    ? 'bg-white text-[#515DEF] shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <Users size={16} />
                            Supervised Classes & Teachers
                        </button>
                    </div>
                </div>

                {activeTab === 'supervised-classes' && (
                    <div className='mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3'>
                        <div className='flex items-center gap-2'>
                            <span className='text-xs font-semibold text-slate-500 uppercase tracking-wider'>Select Supervised Class:</span>
                            <div className='flex flex-wrap gap-1.5'>
                                {SUPERVISED_CLASSES_LIST.length === 0 ? (
                                    <span className='text-xs text-slate-400'>No classes yet.</span>
                                ) : (
                                    SUPERVISED_CLASSES_LIST.map((cls) => (
                                        <button
                                            key={cls.id}
                                            type='button'
                                            onClick={() => setSelectedClassId(cls.id)}
                                            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                                                (selectedClassId || currentSupervisedClass?.id) === cls.id
                                                    ? 'bg-[#515DEF] text-white shadow-sm'
                                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                            }`}
                                        >
                                            {cls.name}
                                        </button>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <TimetableChangePanel
                requestedBy={nameLabel}
                requestedByRole='Coordinator'
            />

            {activeTab === 'my-schedule' ? (
                <TeacherWeeklyTimetable
                    schedule={COORDINATOR_OWN_SCHEDULE}
                    mode='coordinator'
                    coordinatorName={nameLabel}
                />
            ) : (
                <TeacherWeeklyTimetable
                    schedule={currentClassSchedule}
                    mode='class'
                    coordinatorName={nameLabel}
                />
            )}
        </section>
    )
}

export default ClassRoutine
