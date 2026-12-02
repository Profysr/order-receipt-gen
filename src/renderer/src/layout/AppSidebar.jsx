import { NavLink, ScrollArea, Stack } from '@mantine/core'
import { IconHistory } from '@tabler/icons-react'

export default function AppSidebar({ activeView, onNavigate }) {
  return (
    <aside className="app-sidebar">
      <div className="app-brand">Amazon Order Preview</div>
      <ScrollArea style={{ flex: '1 1 auto', minHeight: 0 }} offsetScrollbars="y">
        <Stack gap={4} p="sm">
          <NavLink
            component="button"
            active={activeView === 'new-order'}
            onClick={() => onNavigate('new-order')}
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
        </Stack>
      </ScrollArea>
    </aside>
  )
}
