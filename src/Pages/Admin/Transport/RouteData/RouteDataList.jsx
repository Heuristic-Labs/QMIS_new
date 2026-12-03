import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const RouteDataList = () => (
    <AdminDelegatedActionNotice
        title='Transport Route Data'
        description='Live transport routes, stops, and assigned riders are consolidated under Route Details & Assigned Route List.'
        ownerLabel='Non-Academic · Transport Oversight'
        noticeTitle='Legacy route data route redirected to live oversight'
        noticeDescription='Use Admin Transport > Route Details or Assigned Route List for live PostgreSQL transport records.'
        backTo='/admin/transport/route-details'
        backLabel='Open Route Details'
        primaryTo='/admin/transport/assigned-route-list'
        primaryLabel='Open Assigned Route List'
    />
)

export default RouteDataList
