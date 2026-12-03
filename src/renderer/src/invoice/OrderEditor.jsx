import { useCallback, useState } from 'react'
import { Tabs } from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { isValidOrderId, isValidSku } from '../../../shared/order.js'
import OrderForm from './OrderForm.jsx'
import OrderPreview from './OrderPreview.jsx'

function requiredValue(label) {
  return (value) => (String(value ?? '').trim() ? null : `${label} is required`)
}

function orderIdValue(label) {
  return (value) => {
    const missing = requiredValue(label)(value)
    if (missing) return missing
    if (!isValidOrderId(value)) {
      return `${label} must be 16 digits (e.g. 123-12345-12345678) or an Amazon ID (e.g. VY-NQQG-83TI)`
    }
    return null
  }
}

function skuValue(label) {
  return (value) => {
    const missing = requiredValue(label)(value)
    if (missing) return missing
    if (!isValidSku(value)) {
      return `${label} must be 10 characters (e.g. VY-NQQG-83TI)`
    }
    return null
  }
}

function priceValue(label) {
  return (value) => {
    const text = String(value ?? '').trim()
    if (!text) return `${label} is required`
    if (!/^\d+(\.\d{1,2})?$/.test(text)) return `${label} must be a valid amount`
    return null
  }
}

function quantityValue(value) {
  const text = String(value ?? '').trim()
  if (!text) return 'Quantity is required'
  if (!/^\d+$/.test(text) || Number(text) < 1) {
    return 'Quantity must be a whole number of 1 or more'
  }
  return null
}

/**
 * OrderEditor — owns the Mantine form state, the Form/Preview tabs and the
 * validation for an order.
 *
 * Used by the New Order page and by the bulk-import edit modal so both
 * screens behave identically.
 *
 * - initialValues: a draft object (see createEmptyDraft / orderToDraft)
 * - onAction: called with the raw form values once validation passes
 * - action: 'save' (bulk edit) or 'download' (new order preview export)
 */
export default function OrderEditor({
  initialValues,
  onAction,
  action = 'save',
  showHeader = true,
  saving = false
}) {
  const form = useForm({
    mode: 'controlled',
    initialValues,
    validate: {
      orderId: orderIdValue('Order ID'),
      senderName: requiredValue('Sender name'),
      senderZip: requiredValue('Sender zip code'),
      shippingDate: requiredValue('Shipping date'),
      expectedDelivery: requiredValue('Expected delivery'),
      purchaseDate: requiredValue('Purchase date'),
      customerName: requiredValue('Customer name'),
      destStreet: requiredValue('Dest street'),
      destState: requiredValue('Dest state'),
      destZip: requiredValue('Dest zip'),
      shippingService: requiredValue('Shipping service'),
      trackingId: requiredValue('Tracking ID'),
      tax: priceValue('Tax'),
      'items.0.productName': requiredValue('Product name'),
      'items.0.asin': requiredValue('ASIN'),
      'items.0.sku': skuValue('SKU'),
      'items.0.orderItemId': requiredValue('Order item ID'),
      'items.0.quantity': quantityValue,
      'items.0.unitPrice': priceValue('Unit price')
    }
  })

  const [tab, setTab] = useState('form')

  const handleAction = useCallback(async () => {
    const validation = form.validate()
    if (validation.hasErrors) {
      // Send the user back to the form so the invalid fields are visible.
      setTab('form')
      notifications.show({
        color: 'red',
        title: 'Check the order',
        message: 'Complete the required fields before saving.'
      })
      return
    }
    await onAction(form.getValues())
    // The download action exports the preview, so show the preview.
    if (action === 'download') setTab('preview')
  }, [action, form, onAction])

  return (
    <Tabs
      value={tab}
      onChange={(value) => setTab(value ?? 'form')}
      keepMounted
      keepMountedMode="display-none"
    >
      <OrderForm
        form={form}
        onAction={handleAction}
        actionLabel={action === 'download' ? 'Download' : 'Save'}
        showHeader={showHeader}
        saving={saving}
        preview={<OrderPreview order={form.getValues()} />}
      />
    </Tabs>
  )
}
