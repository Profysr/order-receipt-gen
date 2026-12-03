// The preview download that is running in the background.
//
// It lives in the sidebar, so it stays visible on every page: leaving the
// bulk screen no longer hides the download. The Stop button ends it.
import { ActionIcon, Button, Group, Loader, Progress, Stack, Text } from '@mantine/core'
import { IconX } from '@tabler/icons-react'
import { stopJob, useActiveJob } from '../pages/bulk/jobRegistry.js'

export default function ExportStatusControl({ collapsed = false }) {
  const job = useActiveJob()

  // Nothing is running: the sidebar looks exactly as it always did.
  if (!job) return null

  const percent = job.total ? Math.round((job.current / job.total) * 100) : 0

  if (collapsed) {
    return (
      <div className="app-export-status app-export-status-collapsed">
        <Loader size={16} />
        <Text size="xs" ta="center">
          {job.current}/{job.total}
        </Text>
        <ActionIcon
          size="sm"
          color="red"
          variant="light"
          aria-label="Stop the download"
          title="Stop the download"
          onClick={() => stopJob(job)}
        >
          <IconX size={14} stroke={1.5} />
        </ActionIcon>
      </div>
    )
  }

  return (
    <div className="app-export-status">
      <Stack gap={4}>
        <Text size="xs" fw={600}>
          {job.stopping ? 'Stopping…' : job.label}
        </Text>
        <Text size="xs" c="dimmed">
          {job.current} of {job.total}
          {job.failed ? ` • ${job.failed} failed` : ''}
        </Text>
        <Progress value={percent} size="sm" animated={!job.stopping} />
        <Button
          size="xs"
          color="red"
          variant="light"
          onClick={() => stopJob(job)}
          leftSection={<IconX size={14} stroke={1.5} />}
        >
          Stop
        </Button>
      </Stack>
    </div>
  )
}
