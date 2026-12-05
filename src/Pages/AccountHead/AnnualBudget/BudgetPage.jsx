import React, { useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import { Plus } from 'lucide-react'
import { toast } from 'react-toastify'
import { PageHeader } from '../../../Common/ui'
import { useFinance } from '../financeDomain/FinanceContext'

const BudgetPage = () => {
    const { annualBudget = [], updateAnnualBudget, setAnnualBudget, financePersistence } = useFinance()
    const [department, setDepartment] = useState('')
    const [category, setCategory] = useState('')
    const [budget, setBudget] = useState('')
    const apiLive = Boolean(financePersistence?.apiEnabled)

    const rows = useMemo(() => (annualBudget || []).map((row) => {
        const variance = Number(row.budget || 0) - Number(row.actual || 0)
        const utilization = row.budget ? (Number(row.actual || 0) / Number(row.budget)) * 100 : 0
        return { ...row, variance, utilization, balance: variance }
    }), [annualBudget])

    const option = {
        color: ['#515DEF', '#8E9BFF'],
        tooltip: { trigger: 'axis' },
        legend: { data: ['Budget', 'Actual'] },
        xAxis: { type: 'category', data: rows.map((row) => row.department) },
        yAxis: { type: 'value' },
        series: [
            { name: 'Budget', type: 'bar', data: rows.map((row) => row.budget) },
            { name: 'Actual', type: 'bar', data: rows.map((row) => row.actual) },
        ],
    }

    const addRow = (event) => {
        event.preventDefault()
        if (!department.trim()) {
            toast.error('Department is required.')
            return
        }
        setAnnualBudget((prev) => [{
            id: `BDG-${Date.now()}`,
            department: department.trim(),
            category: category.trim(),
            budget: Number(budget) || 0,
            actual: 0,
        }, ...(prev || [])])
        setDepartment('')
        setCategory('')
        setBudget('')
        toast.success(apiLive ? 'Budget line queued for Finance server save.' : 'Budget line added locally.')
    }

    return (
        <section className='space-y-4'>
            <PageHeader title='Annual budget vs actual' />

            <form onSubmit={addRow} className='bg-white rounded-2xl shadow-md p-4 flex flex-wrap gap-3 items-end'>
                <label className='text-sm font-semibold'>Department
                    <input value={department} onChange={(e) => setDepartment(e.target.value)} className='mt-1 block w-44 border border-[#D9D9D9] rounded-md px-2 py-1.5 text-sm' />
                </label>
                <label className='text-sm font-semibold'>Category
                    <input value={category} onChange={(e) => setCategory(e.target.value)} className='mt-1 block w-44 border border-[#D9D9D9] rounded-md px-2 py-1.5 text-sm' />
                </label>
                <label className='text-sm font-semibold'>Budget
                    <input type='number' min='0' value={budget} onChange={(e) => setBudget(e.target.value)} className='mt-1 block w-36 border border-[#D9D9D9] rounded-md px-2 py-1.5 text-sm' />
                </label>
                <button type='submit' className='inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#515DEF] px-4 text-sm font-semibold text-white'>
                    <Plus size={16} /> Add department
                </button>
            </form>

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h2 className='text-xl font-semibold'>Annual budget vs actual</h2>
                {rows.length > 0 ? (
                    <ReactECharts option={option} style={{ height: 280 }} />
                ) : (
                    <p className='text-sm text-[#667085] mt-3'>No budget rows yet. Add a department above.</p>
                )}
            </div>
            <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                <table className='w-full text-sm'>
                    <thead className='text-xs bg-[#EDEEF5]'>
                        <tr>{['Department', 'Budget', 'Actual', 'Balance', 'Utilization %', 'Variance', 'Flag'].map((label) => (
                            <th key={label} className='px-2 py-3 text-left'>{label}</th>
                        ))}</tr>
                    </thead>
                    <tbody>
                        {rows.length === 0 && (
                            <tr><td colSpan={7} className='px-2 py-6 text-center text-[#667085]'>No annual budget rows on the Finance server yet.</td></tr>
                        )}
                        {rows.map((row) => (
                            <tr key={row.id} className='border-b border-[#f2f4f7]'>
                                <td className='px-2 py-3'>{row.department}{row.category ? ` · ${row.category}` : ''}</td>
                                <td className='px-2 py-3'>
                                    <input type='number' value={row.budget} onChange={(event) => updateAnnualBudget(row.id, 'budget', event.target.value)} className='w-28 border border-[#D9D9D9] rounded-md px-2 py-1' />
                                </td>
                                <td className='px-2 py-3'>
                                    <input type='number' value={row.actual} onChange={(event) => updateAnnualBudget(row.id, 'actual', event.target.value)} className='w-28 border border-[#D9D9D9] rounded-md px-2 py-1' />
                                </td>
                                <td className='px-2 py-3'>{row.balance}</td>
                                <td className='px-2 py-3'>{row.utilization.toFixed(1)}</td>
                                <td className='px-2 py-3'>{row.variance}</td>
                                <td className={`px-2 py-3 font-medium ${row.variance < 0 ? 'text-[#FF5722]' : 'text-[#4CAF50]'}`}>
                                    {row.variance < 0 ? 'Increase' : 'Decrease'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    )
}

export default BudgetPage
