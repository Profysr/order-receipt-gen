import { Group, Text, Title } from '@mantine/core'

export default function AppToolbar({ viewName }) {
  return (
    <header className="app-toolbar">
      <Group justify="space-between" align="center">
        <Title order={3}>{viewName}</Title>
        <Text size="sm" c="dimmed">
          Local order preview • SQLite storage
        </Text>
      </Group>
    </header>
  )
}
