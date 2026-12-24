export const SUMMARY_CARDS = [
    { label: 'Total Sales Today', value: '—', sub: 'From canteen orders' },
    { label: 'Total Sales This Month', value: '—', sub: 'From canteen orders' },
    { label: 'Inventory Consumption Cost', value: '—', sub: 'From inventory register' },
    { label: 'Wastage Cost', value: '—', sub: 'From wastage records' },
    { label: 'Pending Vendor Bills', value: '—', sub: 'From purchase records' },
    { label: 'Top Selling Menu Item', value: '—', sub: 'From canteen orders' },
    { label: 'Report Categories', value: '5', sub: 'Sales, Inventory, Wastage, Vendor, Orders' },
]

export const REPORT_CATEGORIES = [
    'Sales Report',
    'Inventory Consumption Report',
    'Wastage Report',
    'Vendor Purchase Report',
    'Order Summary Report',
]

export const SALES_REPORT = []
export const INVENTORY_CONSUMPTION_REPORT = []
export const WASTAGE_REPORT = []
export const VENDOR_PURCHASE_REPORT = []

export const orderStatusBadgeColor = {
    Preparing: 'bg-[#2196F333] text-[#2196F3]',
    Ready: 'bg-[#FF980033] text-[#FF9800]',
    Completed: 'bg-[#4CAF5033] text-[#4CAF50]',
    Cancelled: 'bg-[#FF000033] text-[#FF0000]',
}
