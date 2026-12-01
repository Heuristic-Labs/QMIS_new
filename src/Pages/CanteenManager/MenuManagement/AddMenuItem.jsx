import CanteenMenuWorkspace from '../../../Common/operations/CanteenMenuWorkspace'
import { publishMenuItem } from './menuData'

const AddMenuItem = () => (
    <CanteenMenuWorkspace
        backPath='/canteen-manager/menu-management'
        storageKey='schoolerp:canteen:menu-draft'
        onPublish={publishMenuItem}
    />
)

export default AddMenuItem
