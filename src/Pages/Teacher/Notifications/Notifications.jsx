import React from 'react'
import StaffNotificationsPage from '../../../Common/Notifications/StaffNotificationsPage'
import { getNotifications, NOTIFICATION_TYPES, typeBadgeColor } from './notificationsData'

const Notifications = () => (
    <StaffNotificationsPage
        fallback={getNotifications()}
        notificationTypes={NOTIFICATION_TYPES}
        typeBadgeColor={typeBadgeColor}
        title='Notifications'
    />
)

export default Notifications
