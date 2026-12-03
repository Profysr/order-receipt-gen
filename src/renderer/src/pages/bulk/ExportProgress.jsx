// Progress of the export: how many previews are written, which ones failed and
// a way to try the failed ones again. Based on the invoice generator's
// PrintProgress, without the cancel button.
import { Badge, Button, Group, Paper, Progress, Stack, Text } from '@mantine/core'
import { IconRefresh } from '@tabler/icons-react'

const statusLabel = {
  pending: 'Pending',
  exporting: 'Writing…',
  succeeded: 'Saved',
  failed: 'Failed'
}

const statusColor = {
  pending: 'gray',
  exporting: 'blue',
  succeeded: 'green',
  failed: 'red'
}

const statusMark = {
  pending: '○',
  exporting: '↻',
  succeeded: '✓',
  failed: '✗'
}

export function ExportProgress({
  current,
  total,
  succeeded,
  failed,
  progress,
  status,
  queue,
  directory,
  onRetry
}) {
  if (!total) return null
  const running = status === 'exporting'

  return (
    <Paper withBorder p="md" radius="sm">
      <Stack gap="sm">
        <Group justify="space-between" wrap="nowrap">
          <Text fw={600} size="sm">
            Exporting previews
          </Text>
          <Text size="sm">
            {succeeded} saved • {failed} failed
          </Text>
        </Group>

        <Progress value={progress} animated={running} />

        <Text size="xs" c="dimmed" style={{ wordBreak: 'break-all' }}>
          {running ? `Image ${current} of ${total}` : `Finished: ${succeeded} of ${total} saved`}
          {directory ? ` • ${directory}` : ''}
        </Text>

        {queue.length > 0 && (
          <Stack gap="xs" style={{ maxHeight: 220, overflowY: 'auto' }}>
            <Text size="xs" fw={600} c="dimmed">
              Files
            </Text>
            {queue.map((job, index) => (
              <Group
                key={job.rowNumber}
                gap="xs"
                wrap="nowrap"
                align="center"
                style={{
                  opacity: job.status === 'pending' ? 0.7 : 1,
                  fontSize: '0.85rem'
                }}
              >
                <Badge
                  size="xs"
                  color={statusColor[job.status]}
                  style={{ width: 20, textAlign: 'center', flexShrink: 0 }}
                >
                  {statusMark[job.status]}
                </Badge>
                <Text
                  size="xs"
                  style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  Row {job.rowNumber} • {job.trackingId || '—'}
                </Text>
                {job.error && (
                  <Text size="xs" c="red" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {job.error}
                  </Text>
                )}
                <Badge size="xs" color={statusColor[job.status]}>
                  {statusLabel[job.status]}
                </Badge>
              </Group>
            ))}
          </Stack>
        )}

        {status === 'done' && failed > 0 && (
          <Button
            size="xs"
            color="red"
            onClick={onRetry}
            leftSection={<IconRefresh size={14} stroke={1.5} />}
          >
            Retry {failed} failed
          </Button>
        )}
      </Stack>
    </Paper>
  )
}
