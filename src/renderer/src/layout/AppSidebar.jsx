import { NavLink, ScrollArea, Stack } from '@mantine/core'
import { IconCloudUpload, IconHistory, IconPlus } from '@tabler/icons-react'
import appIcon from '../../../../resources/icon.png'

export default function AppSidebar({ activeView, onNavigate }) {
  return (
    <aside className="app-sidebar">
      <div className="app-brand">
        <img src={appIcon} alt="Amazon Order Preview" style={{ width: 32, height: 32, display: 'block', margin: '0 auto' }} />
      </div>
      <ScrollArea style={{ flex: '1 1 auto', minHeight: 0 }} offsetScrollbars="y">
        <Stack gap={4} p="sm">
          <NavLink
            component="button"
            active={activeView === 'new-order'}
            onClick={() => onNavigate('new-order')}
            leftSection={<IconPlus size={16} />}
            label="New order"
            style={{ textAlign: 'left' }}
          />
          <NavLink
            component="button"
            active={activeView === 'history'}
            onClick={() => onNavigate('history')}
            leftSection={<IconHistory size={16} />}
            label="History"
            style={{ textAlign: 'left' }}
          />
          <NavLink
            component="button"
            active={activeView === 'bulk-orders'}
            onClick={() => onNavigate('bulk-orders')}
            leftSection={<IconCloudUpload size={16} />}
            label="Bulk orders"
            style={{ textAlign: 'left' }}
          />
        </Stack>
      </ScrollArea>
    </aside>
  )
}
