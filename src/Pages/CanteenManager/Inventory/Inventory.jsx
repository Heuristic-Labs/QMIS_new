import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import InventoryRegister from '../../../Common/operations/InventoryRegister'
import { useHydratedRows } from '../../../services/useHydratedRows'
import { usesCampusApiForKey } from '../../../services/campusJsonStore'
import {
    CATEGORIES,
    UNITS,
    getInventoryItems,
    hydrateInventoryItemsFromApi,
    INVENTORY_ITEMS_STORAGE_KEY,
    upsertInventoryItem,
} from './inventoryData'

const columns = [
    { key: 'id', label: 'Item ID', required: true },
    { key: 'name', label: 'Ingredient', required: true },
    { key: 'category', label: 'Category' },
    { key: 'quantity', label: 'Available' },
    { key: 'unit', label: 'Unit' },
    { key: 'reorderLevel', label: 'Reorder at' },
    { key: 'status', label: 'Status', required: true },
]

const emptyForm = { name: '', category: 'Essentials', quantity: '', unit: 'kg', reorderLevel: '' }

const Inventory = () => {
    const loaded = useHydratedRows(getInventoryItems, hydrateInventoryItemsFromApi)
    const [records, setRecords] = useState(loaded)
    const [form, setForm] = useState(emptyForm)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const connected = usesCampusApiForKey(INVENTORY_ITEMS_STORAGE_KEY)

    useEffect(() => {
        setRecords(loaded)
    }, [loaded])

    const submit = async (event) => {
        event.preventDefault()
        if (!form.name.trim()) {
            setError('Ingredient name is required.')
            return
        }
        if (!Number.isFinite(Number(form.quantity))) {
            setError('Quantity must be a number.')
            return
        }
        setSaving(true)
        setError('')
        const loadedOk = connected ? await hydrateInventoryItemsFromApi() : true
        if (connected && !loadedOk) {
            setSaving(false)
            setError('Could not load current stock. Nothing was saved.')
            return
        }
        const current = getInventoryItems()
        const existing = current.find((row) => String(row.name || '').trim().toLowerCase() === form.name.trim().toLowerCase())
        const result = await upsertInventoryItem(existing ? { ...form, id: existing.id } : form)
        setSaving(false)
        if (result?.success === false) {
            setError(result.message || 'The stock change was not saved.')
            return
        }
        setRecords(getInventoryItems())
        setForm(emptyForm)
        toast.success('Inventory saved to the campus canteen stock.')
    }

    return (
        <div className='space-y-4'>
            <form onSubmit={submit} className='grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 shadow-md md:grid-cols-6'>
                <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder='Ingredient' className='min-h-10 rounded-lg border border-[#D9D9D9] px-3 text-sm md:col-span-2' />
                <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className='min-h-10 rounded-lg border border-[#D9D9D9] px-3 text-sm'>
                    {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                </select>
                <input value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} placeholder='Quantity' type='number' className='min-h-10 rounded-lg border border-[#D9D9D9] px-3 text-sm' />
                <select value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} className='min-h-10 rounded-lg border border-[#D9D9D9] px-3 text-sm'>
                    {UNITS.map((unit) => <option key={unit}>{unit}</option>)}
                </select>
                <input value={form.reorderLevel} onChange={(event) => setForm({ ...form, reorderLevel: event.target.value })} placeholder='Reorder at' type='number' className='min-h-10 rounded-lg border border-[#D9D9D9] px-3 text-sm' />
                <button type='submit' disabled={saving} className='min-h-10 rounded-lg bg-[#515DEF] px-4 text-sm font-semibold text-white disabled:opacity-60 md:col-span-6 md:justify-self-start'>
                    {saving ? 'Saving…' : 'Save stock change'}
                </button>
                {error && <p className='text-sm font-medium text-[#F44336] md:col-span-6'>{error}</p>}
            </form>
            <InventoryRegister
                connected={connected}
                records={records}
                columns={columns}
                categories={CATEGORIES}
                caption='Canteen ingredient inventory register'
                title='Canteen ingredient inventory'
                description='Kitchen stock saved for this campus. Quantity and reorder level come from the canteen inventory collection.'
                rowKey='id'
            />
        </div>
    )
}

export default Inventory
