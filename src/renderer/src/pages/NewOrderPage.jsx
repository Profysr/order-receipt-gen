import { useCallback, useEffect, useState } from 'react'
import { useForm } from '@mantine/form'
import { Alert, Button, Flex, Loader, ScrollArea } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconAlertCircle } from '@tabler/icons-react'
import OrderForm from '../invoice/OrderForm.jsx'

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

function createInitialValues(bootstrap) {
  const now = localDateParts()
  return {
    orderNumber: bootstrap?.orderNumber || '',
    trackingNumber: '',
    orderDate: now.date,
    buyerName: '',
    shippingAddress: '',
    paymentMethod: '',
    itemsTotal: '',
    tax: '',
    grandTotal: '',
    items: [{ product: '', quantity: 1, price: '', productImage: '' }]
  }
}

function requiredValue(label) {
  return (value) => (String(value ?? '').trim() ? null : `${label} is required`)
}

function priceValue(label) {
  return (value) => {
    const text = String(value ?? '').trim()
    if (!text) return `${label} is required`
    if (!/^\d+(\.\d{1,2})?$/.test(text)) return `${label} must be a valid amount`
    return null
  }
}

export function NewOrderEditor({ bootstrap, editOrder = null }) {
  const initialValues = editOrder
    ? { ...createInitialValues(bootstrap), ...editOrder, items: editOrder.items || [] }
    : createInitialValues(bootstrap)

  const [orderId, setOrderId] = useState(() => editOrder?.id ?? createId())
  const [saving, setSaving] = useState(false)

  const form = useForm({
    mode: 'controlled',
    initialValues,
    validate: {
      orderNumber: requiredValue('Order number'),
      trackingNumber: requiredValue('Tracking number'),
      orderDate: requiredValue('Order date'),
      buyerName: requiredValue('Buyer name'),
      shippingAddress: requiredValue('Shipping address'),
      paymentMethod: requiredValue('Payment method'),
      itemsTotal: priceValue('Items total'),
      tax: priceValue('Tax'),
      grandTotal: priceValue('Grand total')
    }
  })

  const handleSave = useCallback(async () => {
    const payload = {
      order: {
        id: orderId,
        orderNumber: form.values.orderNumber,
        trackingNumber: form.values.trackingNumber,
        orderDate: form.values.orderDate,
        buyerName: form.values.buyerName,
        shippingAddress: form.values.shippingAddress,
        paymentMethod: form.values.paymentMethod,
        itemsTotal: Number(form.values.itemsTotal) || 0,
        tax: Number(form.values.tax) || 0,
        grandTotal: Number(form.values.grandTotal) || 0
      },
      items: form.values.items.map((item) => ({
        product: item.product || '',
        quantity: Number(item.quantity) || 0,
        price: Number(item.price) || 0,
        productImage: item.productImage || ''
      }))
    }

    // Validate required fields before saving
    if (!payload.order.orderNumber.trim()) {
      notifications.show({ color: 'red', title: 'Order number is required' })
      return
    }
    if (!payload.order.trackingNumber.trim()) {
      notifications.show({ color: 'red', title: 'Tracking number is required' })
      return
    }
    if (!payload.order.buyerName.trim()) {
      notifications.show({ color: 'red', title: 'Buyer name is required' })
      return
    }

    setSaving(true)
    try {
      const result = await window.orderApi.saveOrder(payload)
      if (result.order?.id) setOrderId(result.order.id)
      notifications.show({
        color: 'green',
        title: 'Order saved',
        message: `Saved ${result.order.orderNumber}`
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
  }, [form, orderId])

  return (
    <Flex gap="sm" mih={0} style={{ height: '100%' }}>
      <ScrollArea style={{ width: '100%', height: '100%' }} offsetScrollbars="y">
        <OrderForm
          form={form}
          onSave={handleSave}
          saving={saving}
        />
      </ScrollArea>
    </Flex>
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
      key={`${bootstrap.orderNumber}-${attempt}-${editOrder?.id ?? 'new'}`}
      bootstrap={bootstrap}
      editOrder={editOrder}
    />
  )
}

export default NewOrderPage
