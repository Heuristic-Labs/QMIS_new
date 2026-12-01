import AdminRoutes from '../Routes/AdminRoutes'
import { canUseClassDetailsApi, refreshClassCatalog } from '../services/classDetailsApi'
import { hydrateEnrolledStudentsFromApi } from '../Common/StudentDatabase/enrolledStudentsData'
import createPortalLayout from './createPortalLayout'

export default createPortalLayout({
    roleKey: 'admin',
    RoutesComponent: AdminRoutes,
    hydrate: async () => {
        if (canUseClassDetailsApi()) refreshClassCatalog()
        await hydrateEnrolledStudentsFromApi()
    },
})
