import { useState } from 'react'
import {
  Button,
  Divider,
  Fieldset,
  Flex,
  Group,
  Stack,
  Text,
  TextInput,
  Title
} from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'

function readImageAsBase64(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

function digitsOnly(value, maxLength) {
  return String(value ?? '').replace(/\D/g, '').slice(0, maxLength)
}

export default function OrderForm({
  form,
  onSave,
  onPreview = null,
  saving = false,
  submitLabel = 'Save order',
  showHeader = true
}) {
  const [imagePreviews, setImagePreviews] = useState({}) // item index -> base64 data URL

  const handleImageChange = async (index, event) => {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    const base64 = await readImageAsBase64(file)
    setImagePreviews((prev) => ({ ...prev, [index]: base64 }))
    form.setFieldValue(`items.${index}.productImage`, base64)
  }

  const handleRemoveImage = (index) => {
    setImagePreviews((prev) => {
      const { [index]: _removed, ...rest } = prev
      return rest
    })
    form.setFieldValue(`items.${index}.productImage`, '')
  }

  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      noValidate
      style={{ display: 'flex', flexDirection: 'column' }}
    >
      {showHeader && (
        <Group justify="space-between" align="flex-start" gap="sm" mb="sm" wrap="nowrap">
          <div>
            <Title order={3}>New order</Title>
            <Text size="xs" c="dimmed">
              Fill the order details and save to the database.
            </Text>
          </div>
          <Group gap="xs">
            {onPreview && (
              <Button type="button" variant="default" onClick={onPreview}>
                Preview
              </Button>
            )}
            <Button type="button" onClick={onSave} loading={saving}>
              {submitLabel}
            </Button>
          </Group>
        </Group>
      )}

      <Stack gap="sm">
          <section>
            <Title order={4}>Order</Title>
            <Stack gap="xs" mt={6}>
              <Flex gap="xs" wrap="wrap">
                <TextInput
                  label="Order number"
                  placeholder="113-6013387-7461851"
                  required
                  style={{ flex: '1 1 240px' }}
                  key={form.key('orderNumber')}
                  {...form.getInputProps('orderNumber')}
                />
                <TextInput
                  label="Tracking number"
                  placeholder="1Z9999999999999999"
                  required
                  style={{ flex: '1 1 240px' }}
                  key={form.key('trackingNumber')}
                  {...form.getInputProps('trackingNumber')}
                  onChange={(event) =>
                    form.setFieldValue('trackingNumber', digitsOnly(event.currentTarget.value, 24))
                  }
                />
              </Flex>
              <Flex gap="xs" wrap="wrap">
                <TextInput
                  label="Order date"
                  type="date"
                  required
                  style={{ flex: '1 1 180px' }}
                  key={form.key('orderDate')}
                  {...form.getInputProps('orderDate')}
                />
                <TextInput
                  label="Payment method"
                  placeholder="Credit card"
                  required
                  style={{ flex: '1 1 240px' }}
                  key={form.key('paymentMethod')}
                  {...form.getInputProps('paymentMethod')}
                />
              </Flex>
            </Stack>
          </section>

          <Divider />

          <section>
            <Title order={4}>Buyer &amp; shipping</Title>
            <Stack gap="xs" mt={6}>
              <TextInput
                label="Buyer name"
                placeholder="Danielle"
                required
                key={form.key('buyerName')}
                {...form.getInputProps('buyerName')}
              />
              <TextInput
                label="Shipping address"
                placeholder="123 Main St, Anytown, ST 12345"
                required
                key={form.key('shippingAddress')}
                {...form.getInputProps('shippingAddress')}
              />
            </Stack>
          </section>

          <Divider />

          <section>
            <Title order={4}>Amounts</Title>
            <Stack gap="xs" mt={6}>
              <Flex gap="xs" wrap="wrap">
                <TextInput
                  label="Items total"
                  placeholder="67.99"
                  type="text"
                  required
                  style={{ flex: '1 1 140px' }}
                  key={form.key('itemsTotal')}
                  {...form.getInputProps('itemsTotal')}
                />
                <TextInput
                  label="Tax"
                  placeholder="5.61"
                  type="text"
                  required
                  style={{ flex: '1 1 120px' }}
                  key={form.key('tax')}
                  {...form.getInputProps('tax')}
                />
                <TextInput
                  label="Grand total"
                  placeholder="73.60"
                  type="text"
                  required
                  style={{ flex: '1 1 140px' }}
                  key={form.key('grandTotal')}
                  {...form.getInputProps('grandTotal')}
                />
              </Flex>
            </Stack>
          </section>

          <Divider />

          <section>
            <Title order={4}>Items</Title>
            <Stack gap="xs" mt={6}>
              {form.values.items.map((item, index) => (
                <Flex key={index} gap="xs" wrap="wrap" style={{ alignItems: 'flex-end' }}>
                  <TextInput
                    label={`Product ${index + 1}`}
                    placeholder="Wireless Mouse"
                    style={{ flex: '2 1 220px' }}
                    key={form.key(`items.${index}.product`)}
                    {...form.getInputProps(`items.${index}.product`)}
                  />
                  <TextInput
                    label="Qty"
                    type="number"
                    placeholder="1"
                    inputMode="numeric"
                    style={{ flex: '1 1 80px' }}
                    key={form.key(`items.${index}.quantity`)}
                    {...form.getInputProps(`items.${index}.quantity`)}
                  />
                  <TextInput
                    label="Price"
                    placeholder="25.00"
                    type="text"
                    style={{ flex: '1 1 100px' }}
                    key={form.key(`items.${index}.price`)}
                    {...form.getInputProps(`items.${index}.price`)}
                  />
                  <Fieldset legend="Product image" style={{ flex: '0 0 150px', minWidth: 0 }}>
                    <Stack gap="xs">
                      <input
                        type="file"
                        accept="image/*"
                        id={`image-input-${index}`}
                        onChange={(event) => handleImageChange(index, event)}
                        style={{ display: 'none' }}
                      />
                      <Button
                        type="button"
                        size="xs"
                        onClick={() => document.getElementById(`image-input-${index}`)?.click()}
                      >
                        {imagePreviews[index] ? 'Change image' : 'Choose image'}
                      </Button>
                      {imagePreviews[index] && (
                        <Group gap="xs" align="center">
                          <img
                            src={imagePreviews[index]}
                            alt="Product preview"
                            style={{
                              width: 60,
                              height: 60,
                              objectFit: 'cover',
                              borderRadius: 4,
                              border: '1px solid #ddd'
                            }}
                          />
                          <Button
                            type="button"
                            size="xs"
                            variant="default"
                            color="red"
                            onClick={() => handleRemoveImage(index)}
                          >
                            <IconTrash size={14} />
                          </Button>
                        </Group>
                      )}
                    </Stack>
                  </Fieldset>
                </Flex>
              ))}
              <Button
                type="button"
                size="xs"
                variant="default"
                leftSection={<IconPlus size={14} />}
                onClick={() =>
                  form.append('items', { product: '', quantity: 1, price: '', productImage: '' })
                }
              >
                Add item
              </Button>
            </Stack>
          </section>
      </Stack>
    </form>
  )
}
