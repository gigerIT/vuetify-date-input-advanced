import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'

import { VAdvancedDateInput } from '@/components/VAdvancedDateInput'
import { VAdvancedDatePicker } from '@/components/VAdvancedDatePicker'

import { render } from '../render'

// Apps test in jsdom, which has no ResizeObserver. Vuetify looks for it on import.
vi.hoisted(() => Reflect.deleteProperty(globalThis, 'ResizeObserver'))

it.each([
  ['picker', VAdvancedDatePicker, {}],
  ['inline input', VAdvancedDateInput, { inline: true }],
  ['open input', VAdvancedDateInput, { menu: true }],
])('mounts the %s without ResizeObserver', async (_name, component, props) => {
  expect('ResizeObserver' in window).toBe(false)
  const errorHandler = vi.fn()
  const wrapper = render(component as any, {
    props,
    attachTo: document.body,
    global: { config: { errorHandler } },
  })
  await flushPromises()

  expect(document.querySelector('.v-advanced-date-picker__day')).not.toBeNull()
  expect(errorHandler).not.toHaveBeenCalled()
  wrapper.unmount()
})
