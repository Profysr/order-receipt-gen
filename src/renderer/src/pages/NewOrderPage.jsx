import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Flex, Group, Loader, Modal } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconAlertCircle, IconDownload } from '@tabler/icons-react'
import OrderEditor from '../invoice/OrderEditor.jsx'
import OrderPreview from '../invoice/OrderPreview.jsx'
import { createEmptyDraft, draftToPayload, orderToDraft } from '../../../shared/order.js'

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `row-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function localDateParts(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0')
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`
  }
}

export function NewOrderEditor({ bootstrap, editOrder = null }) {
  const today = localDateParts().date
  const initialValues = editOrder
    ? { ...createEmptyDraft({ date: today }), ...orderToDraft(editOrder) }
    : createEmptyDraft({ date: today })

  const [orderId, setOrderId] = useState(() => editOrder?.id ?? createId())
  const [saving, setSaving] = useState(false)
  const [previewDraft, setPreviewDraft] = useState(null)

  const handleSave = useCallback(
    async (values) => {
      let payload
      try {
        payload = draftToPayload(values, orderId)
      } catch (error) {
        notifications.show({
          color: 'red',
          title: 'Order not ready',
          message: error instanceof Error ? error.message : String(error)
        })
        return
      }

      setSaving(true)
      try {
        const result = await window.orderApi.saveOrder(payload)
        if (result.order?.id) setOrderId(result.order.id)
        notifications.show({
          color: 'green',
          title: 'Order saved',
          message: `Saved ${result.order.order_id}`
        })
      } catch (error) {
        notifications.show({
          color: 'red',
          title: 'Save failed',
          message: error instanceof Error ? error.message : String(error)
        })
      } finally {
        setSaving(false)
      }
    },
    [orderId]
  )

  const handleDownloadPreview = useCallback(() => {
    if (!previewDraft) return
    // shortcut: no PNG/JPEG export API yet; window.print() lets the user Save as PDF.
    // Upgrade to orderApi.downloadOrderPreview when the backend endpoint lands.
    window.print()
  }, [previewDraft])

  return (
    <>
      <div className="app-content-panel">
        <OrderEditor
          initialValues={initialValues}
          onSave={handleSave}
          onPreview={setPreviewDraft}
          saving={saving}
        />
      </div>

      <Modal
        opened={Boolean(previewDraft)}
        onClose={() => setPreviewDraft(null)}
        title="Order preview"
        size="lg"
        centered
      >
        <Group justify="flex-end" px="md" pb="xs" wrap="nowrap">
          <Button
            size="xs"
            leftSection={<IconDownload size={14} />}
            onClick={handleDownloadPreview}
          >
            Download Preview
          </Button>
        </Group>
        <OrderPreview order={previewDraft} />
      </Modal>
    </>
  )
}

export function NewOrderPage({ editOrder = null }) {
  const [bootstrap, setBootstrap] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    const request = window.orderApi?.getBootstrap
      ? window.orderApi.getBootstrap()
      : Promise.reject(new Error('The application API is unavailable.'))

    request
      .then((data) => {
        if (active) setBootstrap(data)
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : String(loadError))
      })

    return () => {
      active = false
    }
  }, [attempt])

  if (error) {
    return (
      <Alert color="red" icon={<IconAlertCircle size={16} />} title="Could not load the order workspace">
        {error}
        <Button variant="light" size="xs" mt="sm" onClick={() => setAttempt((value) => value + 1)}>
          Retry
        </Button>
      </Alert>
    )
  }

  if (!bootstrap) {
    return (
      <Flex justify="center" align="center" mih={300}>
        <Loader size="sm" />
      </Flex>
    )
  }

  return (
    <NewOrderEditor
      key={`${attempt}-${editOrder?.id ?? 'new'}`}
      bootstrap={bootstrap}
      editOrder={editOrder}
    />
  )
}

export default NewOrderPage
