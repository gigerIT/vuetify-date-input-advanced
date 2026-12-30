import { flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { aliases as mdAliases, md } from 'vuetify/iconsets/md'
import { aliases as mdiAliases, mdi as mdiClassSet } from 'vuetify/iconsets/mdi'
import {
  aliases as mdiSvgAliases,
  mdi as mdiSvgSet,
} from 'vuetify/iconsets/mdi-svg'

import { VAdvancedDateInput } from '@/components/VAdvancedDateInput'
import type {
  AdvancedDateInputClosePayload,
  AdvancedDateInputCommitPayload,
  AdvancedDateInputDraft,
  AdvancedDateInputInvalidPayload,
  AdvancedDateInputPublicInstance,
  NormalizedRange,
} from '@/types'

import { render, renderWithVuetify } from '../render'

const dialogStub = {
  name: 'VDialog',
  props: ['modelValue', 'fullscreen'],
  template: '<div><slot /></div>',
}

const menuStub = {
  name: 'VMenu',
  props: [
    'modelValue',
    'closeOnContentClick',
    'offset',
    'minWidth',
    'openOnClick',
  ],
  template: '<div><slot name="activator" :props="{}" /><slot /></div>',
}

const activatorClickMenuStub = {
  name: 'VMenu',
  props: [
    'modelValue',
    'closeOnContentClick',
    'offset',
    'minWidth',
    'openOnClick',
  ],
  emits: ['update:modelValue'],
  setup(props: { openOnClick?: boolean }, { emit, slots }: any) {
    return () =>
      h('div', [
        slots.activator?.({
          props:
            props.openOnClick === false
              ? {}
              : {
                  onClick: () => emit('update:modelValue', true),
                },
        }),
        slots.default?.(),
      ])
  },
}

type PickerDraftChangeHandler = (
  value: NormalizedRange<Date>,
  context: { origin: 'external' | 'internal' },
) => void

const inputIconCases = [
  {
    name: 'Material Icons',
    vuetify: {
      icons: {
        defaultSet: 'md',
        aliases: mdAliases,
        sets: { md },
      },
    },
    assertIcon: (wrapper: ReturnType<typeof render>) => {
      const startIcon = wrapper.get(
        '[data-range-field="start"] .v-field__prepend-inner',
      )

      expect(startIcon.html()).toContain('material-icons')
      expect(startIcon.text()).toContain('event')
    },
  },
  {
    name: 'Material Design Icons',
    vuetify: {
      icons: {
        defaultSet: 'mdi',
        aliases: mdiAliases,
        sets: { mdi: mdiClassSet },
      },
    },
    assertIcon: (wrapper: ReturnType<typeof render>) => {
      expect(
        wrapper
          .get('[data-range-field="start"] .v-field__prepend-inner')
          .html(),
      ).toContain('mdi-calendar')
    },
  },
  {
    name: 'Material Design Icons SVG',
    vuetify: {
      icons: {
        defaultSet: 'mdi',
        aliases: mdiSvgAliases,
        sets: { mdi: mdiSvgSet },
      },
    },
    assertIcon: (wrapper: ReturnType<typeof render>) => {
      expect(
        wrapper
          .find(
            '[data-range-field="start"] .v-field__prepend-inner svg.v-icon__svg',
          )
          .exists(),
      ).toBe(true)
    },
  },
] as const

const testFieldIcon = () => h('span', { class: 'test-field-icon' }, 'custom')

function toLocalYmd(date: Date | null | undefined) {
  if (!date) return null

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function allowOnly(...allowedDates: string[]) {
  const allowed = new Set(allowedDates)

  return (date: unknown) => {
    return date instanceof Date && allowed.has(toLocalYmd(date) ?? '')
  }
}

function monthLabels(wrapper: ReturnType<typeof render>) {
  return wrapper
    .findAll('.v-advanced-date-picker__month-label-text')
    .map((node) => node.text())
}

function pickerLiveText(wrapper: ReturnType<typeof render>) {
  return wrapper.get('.v-advanced-date-picker__live').text().trim()
}

function lastEmitted<T>(
  wrapper: ReturnType<typeof render>,
  eventName: string,
): T | undefined {
  return wrapper.emitted(eventName)?.at(-1)?.[0] as T | undefined
}

function publicHandle(wrapper: ReturnType<typeof render>) {
  return wrapper.vm as unknown as AdvancedDateInputPublicInstance<Date>
}

function rangeInput(
  wrapper: ReturnType<typeof render>,
  field: 'start' | 'end',
) {
  return wrapper.get<HTMLInputElement>(`[data-range-field="${field}"] input`)
}

function rangeFieldComponent(
  wrapper: ReturnType<typeof render>,
  field: 'start' | 'end',
) {
  return wrapper.findAllComponents({ name: 'VTextField' })[
    field === 'start' ? 0 : 1
  ]!
}

function rangeInputValues(wrapper: ReturnType<typeof render>) {
  return {
    start: rangeInput(wrapper, 'start').element.value,
    end: rangeInput(wrapper, 'end').element.value,
  }
}

function rangeShell(wrapper: ReturnType<typeof render>) {
  return wrapper.get('.v-advanced-date-input--range')
}

async function waitForInputSelection() {
  if (typeof requestAnimationFrame === 'function') {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve())
    })
    return
  }

  await Promise.resolve()
}

function deferredValue<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void
  const promise = new Promise<T>((nextResolve) => {
    resolve = nextResolve
  })

  return {
    promise,
    resolve,
  }
}

async function runWithDesktopWidth(
  callback: () => Promise<void> | void,
  width = 1440,
) {
  const originalWidth = window.innerWidth

  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  })
  window.dispatchEvent(new Event('resize'))

  try {
    await callback()
  } finally {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: originalWidth,
    })
    window.dispatchEvent(new Event('resize'))
  }
}

describe('VAdvancedDateInput', () => {
  it.each(inputIconCases)(
    'renders the default calendar icon with $name',
    async ({ vuetify, assertIcon }) => {
      await runWithDesktopWidth(() => {
        const wrapper = render(VAdvancedDateInput, {
          props: {
            modelValue: null,
          },
          global: {
            stubs: {
              VMenu: menuStub,
            },
          },
          vuetify,
        })

        try {
          assertIcon(wrapper)
        } finally {
          wrapper.unmount()
        }
      })
    },
  )

  it('forwards navigation icon overrides to the internal picker', async () => {
    await runWithDesktopWidth(() => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          month: 0,
          year: 2026,
          prevIcon: 'mdi:mdi-minus',
          nextIcon: 'mdi:mdi-plus',
        },
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
        vuetify: {
          icons: {
            defaultSet: 'md',
            aliases: mdAliases,
            sets: {
              md,
              mdi: mdiClassSet,
            },
          },
        },
      })

      try {
        expect(
          wrapper.find('button[aria-label="Previous month"]').html(),
        ).toContain('mdi-minus')
        expect(
          wrapper.find('button[aria-label="Next month"]').html(),
        ).toContain('mdi-plus')
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('renders disabled constrained navigation buttons through the input wrapper', async () => {
    await runWithDesktopWidth(() => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          month: 1,
          year: 2026,
          months: 1,
          allowedDates: allowOnly('2026-01-15', '2026-02-05'),
          max: new Date(2026, 3, 30),
        },
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      try {
        expect(
          wrapper
            .find('button[aria-label="Previous month"]')
            .attributes('disabled'),
        ).toBeUndefined()
        expect(
          wrapper
            .find('button[aria-label="Next month"]')
            .attributes('disabled'),
        ).toBeDefined()
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('accepts component icon values for field icon overrides', async () => {
    await runWithDesktopWidth(() => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          startFieldProps: {
            prependInnerIcon: testFieldIcon,
          },
          endFieldProps: {
            appendInnerIcon: testFieldIcon,
          },
        },
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      try {
        expect(wrapper.findAll('.test-field-icon')).toHaveLength(2)
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('forwards the optional title to the desktop picker', () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          title: 'Departure Date',
        },
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      expect(wrapper.find('.v-advanced-date-picker__title').text()).toBe(
        'Departure Date',
      )
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it.each([
    { name: 'desktop menu', width: 1280, inline: false },
    { name: 'mobile fullscreen dialog', width: 375, inline: false },
    { name: 'desktop inline', width: 1280, inline: true },
    { name: 'mobile inline', width: 375, inline: true },
  ])('forwards the header slot to the $name picker', ({ width, inline }) => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: width,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          inline,
        },
        slots: {
          header: '<label class="one-way">One way</label>',
        },
        global: {
          stubs: {
            VDialog: dialogStub,
            VMenu: menuStub,
          },
        },
      })

      expect(
        wrapper.findAll('.v-advanced-date-picker__header .one-way'),
      ).toHaveLength(1)
      expect(
        wrapper.find('.v-advanced-date-picker--mobile-fullscreen').exists(),
      ).toBe(width === 375 && !inline)
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('forwards range-specific titles to the desktop picker', () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          title: 'Travel dates',
          titleStartDate: 'Departure Date',
          titleEndDate: 'Return Date',
        },
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      expect(wrapper.find('.v-advanced-date-picker__title').text()).toBe(
        'Departure Date',
      )
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('uses a fullscreen dialog on mobile', () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
        },
        attachTo: document.body,
      })

      const dialog = wrapper.findComponent({ name: 'VDialog' })

      expect(dialog.exists()).toBe(true)
      expect(dialog.props('fullscreen')).toBe(true)
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it.each([
    ['a press', 'mousedown', { focusVisible: false }],
    ['Enter', 'keydown', undefined],
  ])(
    'asks for the matching focus ring when %s opens the mobile dialog',
    async (_case, event, focusOptions) => {
      const originalWidth = window.innerWidth
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: 375,
      })
      window.dispatchEvent(new Event('resize'))

      const focus = vi.spyOn(HTMLButtonElement.prototype, 'focus')
      const wrapper = render(VAdvancedDateInput, {
        props: { modelValue: new Date(2026, 0, 5), range: false },
        attachTo: document.body,
        global: { stubs: { VDialog: dialogStub } },
      })

      try {
        await wrapper
          .get(event === 'mousedown' ? '.v-field' : 'input')
          .trigger(event, { key: 'Enter' })
        await vi.waitFor(() => expect(focus).toHaveBeenCalled())

        expect(focus).toHaveBeenLastCalledWith(focusOptions)
      } finally {
        wrapper.unmount()
        focus.mockRestore()
        Object.defineProperty(window, 'innerWidth', {
          configurable: true,
          writable: true,
          value: originalWidth,
        })
        window.dispatchEvent(new Event('resize'))
      }
    },
  )

  it.each([
    ['error messages', { errorMessages: 'Already booked' }],
    ['a failing rule', { rules: [() => 'Already booked'] }],
  ])('marks both range fields for %s', async (_case, extraProps) => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: [new Date(2026, 0, 5), new Date(2026, 0, 9)],
        ...extraProps,
      },
    })

    await (
      wrapper.vm as unknown as AdvancedDateInputPublicInstance<Date>
    ).validate()
    await wrapper.vm.$nextTick()

    const fields = wrapper.findAll('.v-advanced-date-input__range-field')

    expect(wrapper.text()).toContain('Already booked')
    expect(fields).toHaveLength(2)
    expect(
      fields.every((field) => field.classes().includes('v-input--error')),
    ).toBe(true)
    wrapper.unmount()
  })

  it('offers a titled way out of the mobile fullscreen dialog', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })
    window.dispatchEvent(new Event('resize'))

    const wrapper = render(VAdvancedDateInput, {
      props: { modelValue: null, label: 'Travel dates', menu: true },
      global: { stubs: { VDialog: dialogStub } },
    })

    try {
      expect(wrapper.get('.v-advanced-date-picker__title').text()).toBe(
        'Travel dates',
      )

      const close = wrapper.get('.v-advanced-date-picker__close')
      expect(close.attributes('aria-label')).toBe('Cancel')
      await close.trigger('click')

      expect(wrapper.emitted('cancel')).toHaveLength(1)
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
    } finally {
      wrapper.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('opens the mobile fullscreen picker on activator press before the single-date input can focus', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          range: false,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      try {
        const input = wrapper.get('input')
        const field = wrapper.findComponent({ name: 'VTextField' })
        const event = new MouseEvent('mousedown', { cancelable: true })

        expect(input.attributes('readonly')).toBeUndefined()

        field.vm.$emit('mousedown:control', event)
        await wrapper.vm.$nextTick()

        expect(event.defaultPrevented).toBe(true)
        expect(input.attributes('readonly')).toBeDefined()
        expect(wrapper.emitted('update:menu')).toEqual([[true]])

        field.vm.$emit('click:control', new MouseEvent('click'))
        await wrapper.vm.$nextTick()

        expect(wrapper.emitted('update:menu')).toEqual([[true]])
      } finally {
        wrapper.unmount()
      }
    }, 375)
  })

  it('keeps the built-in single-date desktop activator editable', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          range: false,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      try {
        const input = wrapper.get('input')

        expect(input.attributes('readonly')).toBeUndefined()

        await input.setValue('Feb 10, 2026')

        expect(wrapper.emitted('update:text')?.at(-1)).toEqual(['Feb 10, 2026'])
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('does not redundantly reopen the mobile fullscreen overlay from Enter on the readonly single-date activator', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
          range: false,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      try {
        const input = wrapper.get('input')

        expect(input.attributes('readonly')).toBeDefined()

        await input.setValue('not a date')
        await input.trigger('keydown', { key: 'Enter' })
        await wrapper.vm.$nextTick()

        expect(wrapper.emitted('update:menu')).toBeUndefined()
        expect(wrapper.emitted('inputInvalid')).toBeUndefined()
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(wrapper.text()).not.toContain('Enter a valid date')
      } finally {
        wrapper.unmount()
      }
    }, 375)
  })

  it('forwards the optional title to the mobile fullscreen picker', () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          title: 'Departure Date',
        },
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      expect(wrapper.find('.v-advanced-date-picker__title').text()).toBe(
        'Departure Date',
      )
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('forwards range-specific titles to the mobile fullscreen picker', () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          title: 'Travel dates',
          titleStartDate: 'Departure Date',
          titleEndDate: 'Return Date',
        },
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      expect(wrapper.find('.v-advanced-date-picker__title').text()).toBe(
        'Departure Date',
      )
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('emits update:menu when the mobile dialog closes itself', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      const dialog = wrapper.findComponent({ name: 'VDialog' })

      dialog.vm.$emit('update:modelValue', false)
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('renders a windowed month list without nav buttons in mobile fullscreen mode', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
          months: 2,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      await wrapper.vm.$nextTick()

      const picker = wrapper.find('.v-advanced-date-picker')

      expect(picker.classes()).toContain(
        'v-advanced-date-picker--mobile-fullscreen',
      )
      expect(picker.classes()).toContain(
        'v-advanced-date-picker--mobile-scroll',
      )
      expect(wrapper.find('button[aria-label="Previous month"]').exists()).toBe(
        false,
      )
      expect(wrapper.find('button[aria-label="Next month"]').exists()).toBe(
        false,
      )
      expect(
        wrapper.findAll('.v-advanced-date-picker__month').length,
      ).toBeGreaterThan(2)
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('renders a windowed month list without nav buttons in mobile inline mode', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          inline: true,
          months: 2,
        },
        attachTo: document.body,
      })

      await wrapper.vm.$nextTick()

      const picker = wrapper.find('.v-advanced-date-picker')

      expect(picker.classes()).not.toContain(
        'v-advanced-date-picker--mobile-fullscreen',
      )
      expect(picker.classes()).toContain(
        'v-advanced-date-picker--mobile-scroll',
      )
      expect(wrapper.find('button[aria-label="Previous month"]').exists()).toBe(
        false,
      )
      expect(wrapper.find('button[aria-label="Next month"]').exists()).toBe(
        false,
      )
      expect(
        wrapper.findAll('.v-advanced-date-picker__month').length,
      ).toBeGreaterThan(2)
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('skips unavailable months in the mobile fullscreen input', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
          month: 1,
          year: 2026,
          months: 1,
          allowedDates: allowOnly('2026-02-10', '2026-04-10'),
        },
        attachTo: document.body,
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      try {
        await wrapper.vm.$nextTick()

        expect(monthLabels(wrapper)).toEqual(['February 2026', 'April 2026'])
      } finally {
        wrapper.unmount()
      }
    }, 375)
  })

  it('keeps the mobile fullscreen picker anchored because the activator input is readonly', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
          range: false,
          month: 0,
          year: 2026,
          months: 2,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      try {
        const input = wrapper.get('input')
        const initialLabels = monthLabels(wrapper)

        expect(input.attributes('readonly')).toBeDefined()
        expect(pickerLiveText(wrapper)).toBe('January 2026')

        await input.setValue('Feb 10, 2026')
        await flushPromises()

        expect(monthLabels(wrapper)).toEqual(initialLabels)
        expect(pickerLiveText(wrapper).endsWith('January 2026')).toBe(true)
      } finally {
        wrapper.unmount()
      }
    }, 375)
  })

  it('parses a typed range and emits the normalized tuple on enter', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('Jan 12, 2026 - Jan 19, 2026')
    await input.trigger('keydown', { key: 'Enter' })

    const emissions = wrapper.emitted('update:modelValue') ?? []
    const finalValue = emissions.at(-1)?.[0] as [Date | null, Date | null]

    expect(finalValue[0]).toBeInstanceOf(Date)
    expect(finalValue[1]).toBeInstanceOf(Date)

    wrapper.unmount()
  })

  it('disables browser autocomplete on the text input', () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
      },
    })

    expect(wrapper.find('input').attributes('autocomplete')).toBe('off')

    wrapper.unmount()
  })

  it.each(['success', 'text-purple', '#033', 'rgba(255, 0, 0, 0.5)'])(
    'forwards the Vuetify field color prop in single-date mode: %s',
    (color) => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          range: false,
          color,
        },
      })

      expect(wrapper.findComponent({ name: 'VTextField' }).props('color')).toBe(
        color,
      )

      wrapper.unmount()
    },
  )

  it('keeps the configured field variant outside inline mode', () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        range: false,
        variant: 'underlined',
      },
    })

    expect(wrapper.findComponent({ name: 'VTextField' }).props('variant')).toBe(
      'underlined',
    )

    wrapper.unmount()
  })

  it('forwards the Vuetify field color prop to both split range inputs', async () => {
    await runWithDesktopWidth(() => {
      const color = 'rgba(255, 0, 0, 0.5)'
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          color,
        },
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      try {
        expect(rangeFieldComponent(wrapper, 'start').props('color')).toBe(color)
        expect(rangeFieldComponent(wrapper, 'end').props('color')).toBe(color)
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('forwards attrs to the desktop range field shell', () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
        },
        attrs: {
          id: 'travel-dates',
          name: 'travelDates',
          'aria-label': 'Travel dates input',
        },
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const shell = rangeShell(wrapper)

      expect(shell.attributes('id')).toBe('travel-dates')
      expect(shell.attributes('name')).toBe('travelDates')
      expect(shell.attributes('aria-label')).toBe('Travel dates input')
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('forwards attrs to the mobile range field shell', () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
        },
        attrs: {
          id: 'travel-dates-mobile',
          name: 'travelDatesMobile',
          'aria-label': 'Travel dates mobile input',
        },
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      const shell = rangeShell(wrapper)

      expect(shell.attributes('id')).toBe('travel-dates-mobile')
      expect(shell.attributes('name')).toBe('travelDatesMobile')
      expect(shell.attributes('aria-label')).toBe('Travel dates mobile input')
      expect(
        wrapper.find('.v-advanced-date-input-shell').attributes('id'),
      ).toBeUndefined()
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('opens the mobile fullscreen picker on activator press before range inputs can focus', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      try {
        const start = rangeInput(wrapper, 'start')
        const end = rangeInput(wrapper, 'end')
        const startField = rangeFieldComponent(wrapper, 'start')
        const event = new MouseEvent('mousedown', { cancelable: true })

        expect(start.attributes('readonly')).toBeUndefined()
        expect(end.attributes('readonly')).toBeUndefined()

        startField.vm.$emit('mousedown:control', event)
        await wrapper.vm.$nextTick()

        expect(event.defaultPrevented).toBe(true)
        expect(start.attributes('readonly')).toBeDefined()
        expect(end.attributes('readonly')).toBeDefined()
        expect(wrapper.emitted('update:menu')).toEqual([[true]])

        startField.vm.$emit('click:control', new MouseEvent('click'))
        await wrapper.vm.$nextTick()

        expect(wrapper.emitted('update:menu')).toEqual([[true]])
      } finally {
        wrapper.unmount()
      }
    }, 375)
  })

  it('does not redundantly reopen the mobile fullscreen overlay from Enter on readonly range activators', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          menu: true,
          text: 'not a date',
        },
        attachTo: document.body,
        global: {
          stubs: {
            VDialog: dialogStub,
          },
        },
      })

      try {
        await rangeInput(wrapper, 'start').trigger('keydown', { key: 'Enter' })
        await wrapper.vm.$nextTick()

        expect(wrapper.emitted('update:menu')).toBeUndefined()
        expect(wrapper.emitted('inputInvalid')).toBeUndefined()
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(wrapper.text()).not.toContain('Enter a valid range')
      } finally {
        wrapper.unmount()
      }
    }, 375)
  })

  it('forwards side-specific field props to the split range inputs', () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        startFieldProps: {
          id: 'travel-start',
          name: 'travelStart',
          ariaLabel: 'Travel start date',
          placeholder: 'Departure',
        },
        endFieldProps: {
          id: 'travel-end',
          name: 'travelEnd',
          ariaLabel: 'Travel end date',
          placeholder: 'Return',
        },
      },
    })

    expect(rangeInput(wrapper, 'start').attributes('id')).toBe('travel-start')
    expect(rangeInput(wrapper, 'start').attributes('name')).toBe('travelStart')
    expect(rangeInput(wrapper, 'start').attributes('aria-label')).toBe(
      'Travel start date',
    )
    expect(rangeInput(wrapper, 'start').attributes('placeholder')).toBe(
      'Departure',
    )
    expect(rangeInput(wrapper, 'end').attributes('id')).toBe('travel-end')
    expect(rangeInput(wrapper, 'end').attributes('name')).toBe('travelEnd')
    expect(rangeInput(wrapper, 'end').attributes('aria-label')).toBe(
      'Travel end date',
    )
    expect(rangeInput(wrapper, 'end').attributes('placeholder')).toBe('Return')

    wrapper.unmount()
  })

  it('renders a shared divider between split range inputs', () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
      },
    })

    expect(
      wrapper.findAll('.v-advanced-date-input__range-divider'),
    ).toHaveLength(1)
    expect(
      wrapper
        .get('[data-range-field="start"]')
        .classes('v-advanced-date-input__range-field--start'),
    ).toBe(true)
    expect(
      wrapper
        .get('[data-range-field="end"]')
        .classes('v-advanced-date-input__range-field--end'),
    ).toBe(true)

    wrapper.unmount()
  })

  it('accepts a full range pasted into either split range input', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    await rangeInput(wrapper, 'end').setValue('Jan 12, 2026 - Jan 19, 2026')
    await wrapper.vm.$nextTick()

    const draft = lastEmitted<AdvancedDateInputDraft<Date>>(
      wrapper,
      'update:draft',
    )

    expect(lastEmitted<string>(wrapper, 'update:text')).toBe(
      'Jan 12, 2026 - Jan 19, 2026',
    )
    expect(draft?.parseStatus).toBe('complete')
    expect(toLocalYmd(draft?.selection.start)).toBe('2026-01-12')
    expect(toLocalYmd(draft?.selection.end)).toBe('2026-01-19')

    wrapper.unmount()
  })

  it('preserves the end split value when editing the start input', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: [
          new Date('2026-01-12T00:00:00.000Z'),
          new Date('2026-01-19T00:00:00.000Z'),
        ],
        rangeSeparator: ' - ',
      },
      attachTo: document.body,
    })

    await rangeInput(wrapper, 'start').setValue('Jan 15, 2026')
    await wrapper.vm.$nextTick()

    const draft = lastEmitted<AdvancedDateInputDraft<Date>>(
      wrapper,
      'update:draft',
    )

    expect(lastEmitted<string>(wrapper, 'update:text')).toBe(
      'Jan 15, 2026 - Jan 19, 2026',
    )
    expect(rangeInputValues(wrapper)).toEqual({
      start: 'Jan 15, 2026',
      end: 'Jan 19, 2026',
    })
    expect(draft?.parseStatus).toBe('complete')
    expect(toLocalYmd(draft?.selection.start)).toBe('2026-01-15')
    expect(toLocalYmd(draft?.selection.end)).toBe('2026-01-19')

    wrapper.unmount()
  })

  it('commits a start split edit without clearing the current end date', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: [
          new Date('2026-01-12T00:00:00.000Z'),
          new Date('2026-01-19T00:00:00.000Z'),
        ],
        rangeSeparator: ' - ',
      },
      attachTo: document.body,
    })

    await rangeInput(wrapper, 'start').setValue('Jan 15, 2026')
    await flushPromises()

    const success = await publicHandle(wrapper).commitInput()
    const value = lastEmitted<readonly [Date | null, Date | null]>(
      wrapper,
      'update:modelValue',
    )

    expect(success).toBe(true)
    expect(toLocalYmd(value?.[0])).toBe('2026-01-15')
    expect(toLocalYmd(value?.[1])).toBe('2026-01-19')

    wrapper.unmount()
  })

  it('preserves the start split value when editing the end input', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: [
          new Date('2026-01-12T00:00:00.000Z'),
          new Date('2026-01-19T00:00:00.000Z'),
        ],
        rangeSeparator: ' - ',
      },
      attachTo: document.body,
    })

    await rangeInput(wrapper, 'end').setValue('Jan 25, 2026')
    await wrapper.vm.$nextTick()

    const draft = lastEmitted<AdvancedDateInputDraft<Date>>(
      wrapper,
      'update:draft',
    )

    expect(lastEmitted<string>(wrapper, 'update:text')).toBe(
      'Jan 12, 2026 - Jan 25, 2026',
    )
    expect(rangeInputValues(wrapper)).toEqual({
      start: 'Jan 12, 2026',
      end: 'Jan 25, 2026',
    })
    expect(draft?.parseStatus).toBe('complete')
    expect(toLocalYmd(draft?.selection.start)).toBe('2026-01-12')
    expect(toLocalYmd(draft?.selection.end)).toBe('2026-01-25')

    wrapper.unmount()
  })

  it('selects all text when focusing a populated split range input', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: [
          new Date('2026-01-12T00:00:00.000Z'),
          new Date('2026-01-19T00:00:00.000Z'),
        ],
      },
      attachTo: document.body,
    })

    const endInput = rangeInput(wrapper, 'end')

    await endInput.trigger('focus')
    await waitForInputSelection()

    expect(wrapper.emitted('update:activeField')?.at(-1)).toEqual(['end'])
    expect(endInput.element.selectionStart).toBe(0)
    expect(endInput.element.selectionEnd).toBe(endInput.element.value.length)

    wrapper.unmount()
  })

  it('selects all text when the controlled active field changes', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          activeField: 'start',
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.setProps({ activeField: 'end' })
      await wrapper.vm.$nextTick()
      await waitForInputSelection()

      const endInput = rangeInput(wrapper, 'end')

      expect(document.activeElement).toBe(endInput.element)
      expect(endInput.element.selectionStart).toBe(0)
      expect(endInput.element.selectionEnd).toBe(endInput.element.value.length)

      wrapper.unmount()
    })
  })

  it('keeps a controlled active field during external model sync', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          activeField: 'end',
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.vm.$nextTick()
      await waitForInputSelection()

      await wrapper.setProps({
        modelValue: [
          new Date('2026-01-13T00:00:00.000Z'),
          new Date('2026-01-20T00:00:00.000Z'),
        ],
      })
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:activeField')).toBeUndefined()
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 13, 2026',
        end: 'Jan 20, 2026',
      })
      expect(document.activeElement).toBe(rangeInput(wrapper, 'end').element)

      wrapper.unmount()
    })
  })

  it('keeps a controlled active field during controlled text mirror sync', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          text: 'Jan 12, 2026 - Jan 19, 2026',
          activeField: 'end',
          rangeSeparator: ' - ',
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.vm.$nextTick()
      await waitForInputSelection()

      await wrapper.setProps({
        modelValue: [
          new Date('2026-01-13T00:00:00.000Z'),
          new Date('2026-01-20T00:00:00.000Z'),
        ],
        text: 'Jan 13, 2026 - Jan 20, 2026',
      })
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:activeField')).toBeUndefined()
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 13, 2026',
        end: 'Jan 20, 2026',
      })
      expect(document.activeElement).toBe(rangeInput(wrapper, 'end').element)

      wrapper.unmount()
    })
  })

  it('moves focus to the end input after a range start is chosen', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-12"]').trigger('click')
      await wrapper.vm.$nextTick()
      await waitForInputSelection()

      expect(document.activeElement).toBe(rangeInput(wrapper, 'end').element)
      expect(wrapper.emitted('update:activeField')?.at(-1)).toEqual(['end'])

      wrapper.unmount()
    })
  })

  it('moves focus to the end input when an internal partial range draft is already mirrored', async () => {
    await runWithDesktopWidth(async () => {
      const start = new Date('2026-01-12T00:00:00.000Z')
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [start, null],
          activeField: 'start',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })
      const onDraftChange = wrapper
        .getComponent({ name: 'VAdvancedDatePicker' })
        .props('onDraftChange') as PickerDraftChangeHandler

      onDraftChange({ start, end: null }, { origin: 'internal' })
      await wrapper.vm.$nextTick()
      await waitForInputSelection()

      expect(document.activeElement).toBe(rangeInput(wrapper, 'end').element)
      expect(wrapper.emitted('update:activeField')?.at(-1)).toEqual(['end'])

      wrapper.unmount()
    })
  })

  it('uses the controlled end active field when the picker opens without a field click', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          activeField: 'end',
          menu: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.setProps({ menu: true })
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-25"]').trigger('click')
      await wrapper.vm.$nextTick()

      const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )

      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
      expect(toLocalYmd(finalValue?.[0])).toBe('2026-01-12')
      expect(toLocalYmd(finalValue?.[1])).toBe('2026-01-25')

      wrapper.unmount()
    })
  })

  it('uses the controlled start active field when the picker opens without a field click', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          activeField: 'start',
          menu: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.setProps({ menu: true })
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-15"]').trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')).toBeUndefined()
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 15, 2026',
        end: 'Jan 19, 2026',
      })
      expect(publicHandle(wrapper).draft.parseStatus).toBe('complete')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-15',
      )
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.end)).toBe(
        '2026-01-19',
      )

      wrapper.unmount()
    })
  })

  it('updates the end date when the picker is opened from the end input', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'end').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-25"]').trigger('click')
      await wrapper.vm.$nextTick()

      const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )

      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
      expect(toLocalYmd(finalValue?.[0])).toBe('2026-01-12')
      expect(toLocalYmd(finalValue?.[1])).toBe('2026-01-25')
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 12, 2026',
        end: 'Jan 25, 2026',
      })

      wrapper.unmount()
    })
  })

  it('keeps the current end month visible when opening from the end input', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-03-19T00:00:00.000Z'),
          ],
          month: 0,
          year: 2026,
          months: 2,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      expect(monthLabels(wrapper)).toEqual(['January 2026', 'February 2026'])

      rangeFieldComponent(wrapper, 'end').vm.$emit(
        'click:control',
        new MouseEvent('click'),
      )
      await wrapper.vm.$nextTick()
      await flushPromises()
      await wrapper.vm.$nextTick()

      expect(
        pickerLiveText(wrapper).endsWith('February 2026, March 2026'),
      ).toBe(true)

      rangeFieldComponent(wrapper, 'start').vm.$emit(
        'click:control',
        new MouseEvent('click'),
      )
      await wrapper.vm.$nextTick()

      expect(
        pickerLiveText(wrapper).endsWith('January 2026, February 2026'),
      ).toBe(true)
      expect(wrapper.emitted('update:month')).toBeUndefined()
      expect(wrapper.emitted('update:year')).toBeUndefined()

      wrapper.unmount()
    })
  })

  it('prefers an explicit split-field click over a different activeField fallback', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          activeField: 'end',
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'start').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-15"]').trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 15, 2026',
        end: 'Jan 19, 2026',
      })
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-15',
      )
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.end)).toBe(
        '2026-01-19',
      )

      wrapper.unmount()
    })
  })

  it('updates the start date when the picker is opened from the start input', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'start').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-15"]').trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([true])
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 15, 2026',
        end: 'Jan 19, 2026',
      })
      expect(publicHandle(wrapper).draft.parseStatus).toBe('complete')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-15',
      )
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.end)).toBe(
        '2026-01-19',
      )

      wrapper.unmount()
    })
  })

  it('switches to end-date selection after replacing the start date from the start input', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'start').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-15"]').trigger('click')
      await wrapper.vm.$nextTick()
      await waitForInputSelection()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([true])
      expect(wrapper.emitted('update:activeField')?.at(-1)).toEqual(['end'])
      expect(document.activeElement).toBe(rangeInput(wrapper, 'end').element)
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 15, 2026',
        end: 'Jan 19, 2026',
      })

      await wrapper.find('[data-date="2026-01-23"]').trigger('click')
      await wrapper.vm.$nextTick()

      const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )

      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
      expect(toLocalYmd(finalValue?.[0])).toBe('2026-01-15')
      expect(toLocalYmd(finalValue?.[1])).toBe('2026-01-23')
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 15, 2026',
        end: 'Jan 23, 2026',
      })

      wrapper.unmount()
    })
  })

  it('uses end constraints after replacing the start date from the start input', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-30T00:00:00.000Z'),
          ],
          month: 0,
          year: 2026,
          allowedStartDates: allowOnly('2026-01-12', '2026-01-19'),
          allowedEndDates: allowOnly('2026-01-23', '2026-01-30'),
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'start').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-19"]').trigger('click')
      await wrapper.vm.$nextTick()
      await waitForInputSelection()

      const endButton = wrapper.find('[data-date="2026-01-23"]')

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:activeField')?.at(-1)).toEqual(['end'])
      expect(document.activeElement).toBe(rangeInput(wrapper, 'end').element)
      expect(endButton.attributes('disabled')).toBeUndefined()
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 19, 2026',
        end: 'Jan 30, 2026',
      })

      await endButton.trigger('click')
      await wrapper.vm.$nextTick()

      const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )

      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
      expect(toLocalYmd(finalValue?.[0])).toBe('2026-01-19')
      expect(toLocalYmd(finalValue?.[1])).toBe('2026-01-23')

      wrapper.unmount()
    })
  })

  it('clears the end date when the start picker selects after the current end', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'start').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-25"]').trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([true])
      expect(wrapper.emitted('update:activeField')?.at(-1)).toEqual(['end'])
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 25, 2026',
        end: '',
      })
      expect(publicHandle(wrapper).draft.parseStatus).toBe('partial')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-25',
      )
      expect(publicHandle(wrapper).draft.selection.end).toBeNull()

      wrapper.unmount()
    })
  })

  it('completes the range after a later start picker selection clears the end date', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'start').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-25"]').trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()

      await wrapper.find('[data-date="2026-01-28"]').trigger('click')
      await wrapper.vm.$nextTick()

      const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )

      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
      expect(toLocalYmd(finalValue?.[0])).toBe('2026-01-25')
      expect(toLocalYmd(finalValue?.[1])).toBe('2026-01-28')
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 25, 2026',
        end: 'Jan 28, 2026',
      })

      wrapper.unmount()
    })
  })

  it('keeps end selection active after a start-side replacement when autoApply is false', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          autoApply: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'start').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-15"]').trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([true])
      expect(wrapper.emitted('update:activeField')?.at(-1)).toEqual(['end'])
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 15, 2026',
        end: 'Jan 19, 2026',
      })

      await wrapper.find('[data-date="2026-01-23"]').trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([true])
      expect(wrapper.emitted('update:activeField')?.at(-1)).toEqual(['end'])
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 15, 2026',
        end: 'Jan 23, 2026',
      })
      expect(publicHandle(wrapper).draft.parseStatus).toBe('complete')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-15',
      )
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.end)).toBe(
        '2026-01-23',
      )

      wrapper.unmount()
    })
  })

  it('consumes a controlled start active-field override after the first picker click', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          activeField: 'start',
          menu: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.setProps({ menu: true })
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-15"]').trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')).toBeUndefined()
      expect(wrapper.emitted('update:activeField')?.at(-1)).toEqual(['end'])
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 15, 2026',
        end: 'Jan 19, 2026',
      })

      await wrapper.find('[data-date="2026-01-23"]').trigger('click')
      await wrapper.vm.$nextTick()

      const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )

      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
      expect(toLocalYmd(finalValue?.[0])).toBe('2026-01-15')
      expect(toLocalYmd(finalValue?.[1])).toBe('2026-01-23')

      wrapper.unmount()
    })
  })

  it('ignores end-field picker dates that are disallowed only for range ends', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          allowedEndDates: allowOnly('2026-01-19'),
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'end').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-18"]').trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 12, 2026',
        end: 'Jan 19, 2026',
      })
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-12',
      )
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.end)).toBe(
        '2026-01-19',
      )
      expect(wrapper.emitted('inputInvalid')).toBeUndefined()

      wrapper.unmount()
    })
  })

  it('forwards blur hooks while keeping typed drafts pending', async () => {
    const onBlur = vi.fn()
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        range: false,
        month: 0,
        year: 2026,
      },
      attrs: {
        onBlur,
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('Jan 12, 2026')
    await input.trigger('blur')
    await flushPromises()

    const currentDraft = publicHandle(wrapper).draft

    expect(onBlur).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(currentDraft.source).toBe('text')
    expect(currentDraft.parseStatus).toBe('complete')
    expect(toLocalYmd(currentDraft.selection.start)).toBe('2026-01-12')

    wrapper.unmount()
  })

  it('forwards keydown hooks without breaking enter handling', async () => {
    const onKeydown = vi.fn()
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
      },
      attrs: {
        onKeydown,
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.trigger('keydown', { key: 'Enter' })

    expect(onKeydown).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([true])

    wrapper.unmount()
  })

  it('rolls back an optimistic Enter open when async field rules fail', async () => {
    const deferredRule = deferredValue<true | string>()
    const asyncRule = vi.fn(async () => await deferredRule.promise)
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        range: false,
        rules: [asyncRule],
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('Jan 12, 2026')
    await input.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('update:menu')).toEqual([[true]])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    deferredRule.resolve('Async required')
    await flushPromises()

    const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
      wrapper,
      'inputInvalid',
    )

    expect(wrapper.emitted('update:menu')).toEqual([[true], [false]])
    expect(payload?.reason).toBe('rule')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.text()).toContain('Async required')

    wrapper.unmount()
  })

  it('opens the overlay from Enter without parsing when inputReadonly is enabled', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          inputReadonly: true,
          range: false,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const input = wrapper.find('input')

      expect(input.attributes('readonly')).toBeDefined()

      await input.setValue('not a date')
      await input.trigger('keydown', { key: 'Enter' })
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([true])
      expect(wrapper.text()).not.toContain('Enter a valid date')
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('still opens the overlay from the single-date field and append icon when inputReadonly is enabled', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          inputReadonly: true,
          range: false,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const field = wrapper.findComponent({ name: 'VTextField' })

      field.vm.$emit('click:control', new MouseEvent('click'))
      await wrapper.vm.$nextTick()

      field.vm.$emit('click:appendInner', new MouseEvent('click'))
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:menu')).toEqual([[true]])
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('does not open the desktop menu from activator props when disabled', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          range: false,
          disabled: true,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: activatorClickMenuStub,
          },
        },
      })

      try {
        const field = wrapper.findComponent({ name: 'VTextField' })

        expect(wrapper.find('input').attributes('disabled')).toBeDefined()

        await field.trigger('click')
        await wrapper.vm.$nextTick()

        expect(wrapper.emitted('update:menu')).toBeUndefined()
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('opens the overlay from readonly split range inputs', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          startFieldProps: {
            readonly: true,
          },
          endFieldProps: {
            readonly: true,
          },
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'start').trigger('click')
      await wrapper.vm.$nextTick()

      await rangeInput(wrapper, 'end').trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:menu')).toEqual([[true]])

      wrapper.unmount()
    })
  })

  it('opens the overlay from Enter on a readonly split field without validating the draft', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          text: 'Jan 20, 2026',
          startFieldProps: {
            readonly: true,
          },
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'start').trigger('keydown', { key: 'Enter' })
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:menu')).toEqual([[true]])
      expect(wrapper.emitted('inputInvalid')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()

      wrapper.unmount()
    })
  })

  it('uses the active end field when opening from Enter on an editable split input', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          activeField: 'end',
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.vm.$nextTick()
      await waitForInputSelection()

      await rangeInput(wrapper, 'end').trigger('keydown', { key: 'Enter' })
      await flushPromises()

      await wrapper.find('[data-date="2026-01-25"]').trigger('click')
      await wrapper.vm.$nextTick()

      const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )

      expect(wrapper.emitted('update:menu')).toEqual([[true], [false]])
      expect(toLocalYmd(finalValue?.[0])).toBe('2026-01-12')
      expect(toLocalYmd(finalValue?.[1])).toBe('2026-01-25')

      wrapper.unmount()
    })
  })

  it('keeps Enter validation on the editable split field when the opposite side is readonly', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          text: 'Jan 20, 2026',
          startFieldProps: {
            readonly: true,
          },
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'end').trigger('keydown', { key: 'Enter' })
      await flushPromises()

      const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
        wrapper,
        'inputInvalid',
      )

      expect(wrapper.emitted('update:menu')).toBeUndefined()
      expect(payload?.reason).toBe('incomplete')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()

      wrapper.unmount()
    })
  })

  it('opens the overlay from Enter on a readonly end split field without changing start-side Enter behavior', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          text: 'Jan 20, 2026',
          endFieldProps: {
            readonly: true,
          },
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'end').trigger('keydown', { key: 'Enter' })
      await wrapper.vm.$nextTick()

      await rangeInput(wrapper, 'start').trigger('keydown', { key: 'Enter' })
      await flushPromises()

      const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
        wrapper,
        'inputInvalid',
      )

      expect(wrapper.emitted('update:menu')).toEqual([[true]])
      expect(payload?.reason).toBe('incomplete')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()

      wrapper.unmount()
    })
  })

  it('keeps picker selection interactive when inputReadonly is enabled', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          inputReadonly: true,
          range: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-12"]').trigger('click')

      const emissions = wrapper.emitted('update:modelValue') ?? []
      const finalValue = emissions.at(-1)?.[0] as Date | null

      expect(finalValue).toBeInstanceOf(Date)

      await wrapper.setProps({ modelValue: finalValue })
      await wrapper.vm.$nextTick()

      expect(wrapper.find('input').element.value).toBe('Jan 12, 2026')
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('keeps apply actions available when inputReadonly is enabled', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
          inputReadonly: true,
          autoApply: false,
          range: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      expect(wrapper.text()).toContain('Apply')
      expect(wrapper.text()).toContain('Cancel')

      await wrapper.find('[data-date="2026-01-12"]').trigger('click')

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()

      const applyButton = wrapper
        .findAll('button')
        .find((button) => button.text() === 'Apply')

      expect(applyButton).toBeDefined()

      await applyButton!.trigger('click')

      const emissions = wrapper.emitted('update:modelValue') ?? []
      const finalValue = emissions.at(-1)?.[0] as Date | null

      expect(finalValue).toBeInstanceOf(Date)
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('keeps the desktop apply menu open on synchronous validation failures', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          autoApply: false,
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.vm.$nextTick()

      const applyButton = wrapper
        .findAll('button')
        .find((button) => button.text() === 'Apply')

      expect(applyButton).toBeDefined()

      await applyButton!.trigger('click')

      const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
        wrapper,
        'inputInvalid',
      )

      expect(wrapper.emitted('update:menu')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(payload?.reason).toBe('incomplete')
      expect(wrapper.text()).toContain('Enter a valid date range')

      wrapper.unmount()
    })
  })

  it('rolls back the optimistic desktop Apply close when async field rules fail', async () => {
    const deferredRule = deferredValue<true | string>()
    const asyncRule = vi.fn(async () => await deferredRule.promise)

    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          autoApply: false,
          menu: true,
          range: false,
          month: 0,
          year: 2026,
          rules: [asyncRule],
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-12"]').trigger('click')
      await wrapper.vm.$nextTick()

      const applyButton = wrapper
        .findAll('button')
        .find((button) => button.text() === 'Apply')

      expect(applyButton).toBeDefined()

      await applyButton!.trigger('click')

      expect(wrapper.emitted('update:menu')).toEqual([[false]])
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('apply')).toBeUndefined()

      deferredRule.resolve('Async required')
      await flushPromises()

      const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
        wrapper,
        'inputInvalid',
      )

      expect(wrapper.emitted('update:menu')).toEqual([[false], [true]])
      expect(payload?.reason).toBe('rule')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('apply')).toBeUndefined()
      expect(wrapper.text()).toContain('Async required')

      wrapper.unmount()
    })
  })

  it('forwards clear hooks without breaking the internal clear flow', async () => {
    const onClickClear = vi.fn()
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: new Date('2026-01-12T00:00:00.000Z'),
        menu: true,
        range: false,
        clearable: true,
      },
      attrs: {
        'onClick:clear': onClickClear,
      },
      attachTo: document.body,
      global: {
        stubs: {
          VDialog: dialogStub,
        },
      },
    })

    wrapper
      .findComponent({ name: 'VTextField' })
      .vm.$emit('click:clear', new MouseEvent('click'))
    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(onClickClear).toHaveBeenCalledTimes(1)
    expect(wrapper.find('input').element.value).toBe('')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])
    expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])

    wrapper.unmount()
  })

  it('moves the range clear affordance to the start field for start-only values', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [new Date('2026-01-12T00:00:00.000Z'), null],
          menu: true,
          clearable: true,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      expect(rangeFieldComponent(wrapper, 'start').props('clearable')).toBe(
        true,
      )
      expect(rangeFieldComponent(wrapper, 'end').props('clearable')).toBe(false)

      rangeFieldComponent(wrapper, 'start').vm.$emit(
        'click:clear',
        new MouseEvent('click'),
      )
      await wrapper.vm.$nextTick()
      await flushPromises()

      expect(rangeInputValues(wrapper)).toEqual({
        start: '',
        end: '',
      })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])

      wrapper.unmount()
    })
  })

  it('keeps a single range clear affordance on the end field for complete ranges', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: [
          new Date('2026-01-12T00:00:00.000Z'),
          new Date('2026-01-19T00:00:00.000Z'),
        ],
        clearable: true,
      },
      attachTo: document.body,
    })

    expect(rangeFieldComponent(wrapper, 'start').props('clearable')).toBe(false)
    expect(rangeFieldComponent(wrapper, 'end').props('clearable')).toBe(true)

    wrapper.unmount()
  })

  it('forwards split append-inner clicks and keeps the end field active for picker selection', async () => {
    const onClickAppendInner = vi.fn()

    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          month: 0,
          year: 2026,
          endFieldProps: {
            appendInnerIcon: testFieldIcon,
          },
        },
        attrs: {
          'onClick:appendInner': onClickAppendInner,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      rangeFieldComponent(wrapper, 'end').vm.$emit(
        'click:appendInner',
        new MouseEvent('click'),
      )
      await wrapper.vm.$nextTick()

      await wrapper.find('[data-date="2026-01-25"]').trigger('click')
      await wrapper.vm.$nextTick()

      const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )

      expect(onClickAppendInner).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('update:activeField')).toContainEqual(['end'])
      expect(toLocalYmd(finalValue?.[0])).toBe('2026-01-12')
      expect(toLocalYmd(finalValue?.[1])).toBe('2026-01-25')

      wrapper.unmount()
    })
  })

  it('keeps clearable support when inputReadonly is enabled', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: new Date('2026-01-12T00:00:00.000Z'),
          menu: true,
          inputReadonly: true,
          range: false,
          clearable: true,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      wrapper
        .findComponent({ name: 'VTextField' })
        .vm.$emit('click:clear', new MouseEvent('click'))
      await wrapper.vm.$nextTick()
      await flushPromises()

      expect(wrapper.find('input').element.value).toBe('')
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('clears the committed model even when field rules reject empty values', async () => {
    await runWithDesktopWidth(async () => {
      const requiredRule = vi.fn((value: string) => !!value || 'Required')
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: new Date('2026-01-12T00:00:00.000Z'),
          menu: true,
          range: false,
          clearable: true,
          rules: [requiredRule],
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      wrapper
        .findComponent({ name: 'VTextField' })
        .vm.$emit('click:clear', new MouseEvent('click'))
      await wrapper.vm.$nextTick()
      await flushPromises()

      const commitPayload = lastEmitted<AdvancedDateInputCommitPayload<Date>>(
        wrapper,
        'inputCommit',
      )

      expect(wrapper.find('input').element.value).toBe('')
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
      expect(wrapper.emitted('inputInvalid')).toBeUndefined()
      expect(commitPayload?.value).toBeNull()

      wrapper.unmount()
    })
  })

  it('emits a single update:text event when a controlled field is cleared', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: new Date('2026-01-12T00:00:00.000Z'),
          text: 'Jan 12, 2026',
          menu: true,
          range: false,
          clearable: true,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const updateTextCount = wrapper.emitted('update:text')?.length ?? 0

      wrapper
        .findComponent({ name: 'VTextField' })
        .vm.$emit('click:clear', new MouseEvent('click'))
      await wrapper.vm.$nextTick()
      await flushPromises()

      expect(wrapper.emitted('update:text')?.length ?? 0).toBe(
        updateTextCount + 1,
      )
      expect(wrapper.emitted('update:text')?.at(-1)).toEqual([''])
      expect(wrapper.find('input').element.value).toBe('')
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])

      wrapper.unmount()
    })
  })

  it('keeps attrs on the picker root in inline mode', () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        inline: true,
        color: 'success',
      },
      attrs: {
        id: 'inline-picker',
        'data-testid': 'inline-picker',
      },
    })

    const picker = wrapper.find('.v-advanced-date-picker')

    expect(wrapper.find('input').exists()).toBe(false)
    expect(picker.attributes('id')).toBe('inline-picker')
    expect(picker.attributes('data-testid')).toBe('inline-picker')
    expect(picker.attributes('color')).toBeUndefined()

    wrapper.unmount()
  })

  it('keeps the inline picker elevated by default when no variant is provided', () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        inline: true,
      },
    })

    const picker = wrapper.get('.v-advanced-date-picker')

    expect(picker.classes()).toContain('v-card--variant-elevated')
    expect(picker.classes()).toContain('elevation-2')

    wrapper.unmount()
  })

  it.each(['outlined', 'text'])(
    'forwards inline variant %s to the picker card',
    (variant) => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          inline: true,
          variant,
        },
      })

      expect(wrapper.get('.v-advanced-date-picker').classes()).toContain(
        `v-card--variant-${variant}`,
      )

      wrapper.unmount()
    },
  )

  it('does not leak a field-only variant into the overlay picker container', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
          variant: 'filled',
        },
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      try {
        expect(
          wrapper
            .findComponent({ name: 'VAdvancedDatePicker' })
            .props('variant'),
        ).toBe('elevated')
        expect(rangeFieldComponent(wrapper, 'start').props('variant')).toBe(
          'filled',
        )
        expect(rangeFieldComponent(wrapper, 'end').props('variant')).toBe(
          'filled',
        )
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('leaves custom activator slots responsible for their own attrs', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
        },
        attrs: {
          id: 'slot-owned-id',
          name: 'slotOwnedName',
        },
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
        slots: {
          activator: ({ props, isOpen }: any) =>
            h(
              'button',
              {
                ...props,
                type: 'button',
                'data-open': String(isOpen),
              },
              'Open picker',
            ),
        },
      })

      const button = wrapper.find('button')

      expect(button.attributes('id')).toBeUndefined()

      await button.trigger('click')

      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([true])
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('does not open a disabled custom activator slot', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          disabled: true,
        },
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
        slots: {
          activator: ({ props, isOpen }: any) =>
            h(
              'button',
              {
                ...props,
                type: 'button',
                'data-open': String(isOpen),
              },
              'Open picker',
            ),
        },
      })

      try {
        const button = wrapper.get('button')

        await button.trigger('click')

        expect(button.attributes('data-open')).toBe('false')
        expect(wrapper.emitted('update:menu')).toBeUndefined()
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('forwards firstDayOfWeek to the inline picker', () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        inline: true,
        months: 1,
        month: 0,
        year: 2026,
        firstDayOfWeek: 1,
      },
    })

    expect(wrapper.findAll('.v-advanced-date-picker__weekday')[0].text()).toBe(
      'M',
    )
  })

  it('does not force the menu overlay to match the activator width', () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
        },
      })

      const menu = wrapper.findComponent({ name: 'VMenu' })

      expect(menu.exists()).toBe(true)
      expect(menu.props('minWidth')).toBe(0)
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('emits update:menu when the desktop menu closes itself', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1440,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const menu = wrapper.findComponent({ name: 'VMenu' })

      menu.vm.$emit('update:modelValue', false)
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
    } finally {
      wrapper?.unmount()

      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalWidth,
      })
      window.dispatchEvent(new Event('resize'))
    }
  })

  it('routes controlled menu=false through closeDraftStrategy="revert"', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          closeDraftStrategy: 'revert',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.setProps({ menu: false })
      await flushPromises()

      const payload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 12, 2026',
        end: 'Jan 19, 2026',
      })
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')).toBeUndefined()
      expect(payload?.reason).toBe('dismiss')
      expect(payload?.strategy).toBe('revert')
      expect(payload?.outcome).toBe('closed')
      expect(toLocalYmd(payload?.draft.selection.start)).toBe('2026-01-20')
      expect(payload?.draft.selection.end).toBeNull()

      wrapper.unmount()
    })
  })

  it('routes controlled menu=false through closeDraftStrategy="commit" for complete drafts', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          range: false,
          autoApply: false,
          closeDraftStrategy: 'commit',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-12"]').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.setProps({ menu: false })
      await flushPromises()

      const value = lastEmitted<Date | null>(wrapper, 'update:modelValue')
      const commitPayload = lastEmitted<AdvancedDateInputCommitPayload<Date>>(
        wrapper,
        'inputCommit',
      )
      const closePayload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(value).toBeInstanceOf(Date)
      expect(toLocalYmd(value)).toBe('2026-01-12')
      expect(wrapper.emitted('update:menu')).toBeUndefined()
      expect(closePayload?.reason).toBe('dismiss')
      expect(closePayload?.strategy).toBe('commit')
      expect(closePayload?.outcome).toBe('closed')
      expect(toLocalYmd(commitPayload?.draft.selection.start)).toBe(
        '2026-01-12',
      )
      expect(commitPayload?.draft.selection.end).toBeNull()

      wrapper.unmount()
    })
  })

  it('reopens controlled overlays when external menu=false is blocked by closeDraftStrategy="commit"', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          autoApply: false,
          closeDraftStrategy: 'commit',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.setProps({ menu: false })
      await flushPromises()

      const invalidPayload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
        wrapper,
        'inputInvalid',
      )
      const closePayload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')).toEqual([[true]])
      expect(invalidPayload?.reason).toBe('incomplete')
      expect(closePayload?.reason).toBe('dismiss')
      expect(closePayload?.strategy).toBe('commit')
      expect(closePayload?.outcome).toBe('blocked')
      expect(wrapper.find('input').element.value).toBe('Jan 20, 2026')

      wrapper.unmount()
    })
  })

  it('shows an error for invalid typed ranges', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('not a range')
    await input.trigger('keydown', { key: 'Enter' })
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:menu')).toBeUndefined()
    expect(wrapper.text()).toContain('Enter a valid date range')

    wrapper.unmount()
  })

  it('updates typed input errors when the locale changes at runtime', async () => {
    const { wrapper, vuetify } = renderWithVuetify(VAdvancedDateInput, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.trigger('focus')
    await input.setValue('not a range')
    await input.trigger('blur')
    await flushPromises()

    expect(wrapper.text()).toContain('Enter a valid date range')
    ;(vuetify as any).locale.current.value = 'cs'
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Zadejte platný rozsah dat')

    wrapper.unmount()
  })

  it('rejects typed dates that fall outside constraints', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        range: false,
        min: new Date('2026-01-05T00:00:00.000Z'),
        max: new Date('2026-01-20T00:00:00.000Z'),
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('Jan 30, 2026')
    await input.trigger('keydown', { key: 'Enter' })
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:menu')).toBeUndefined()
    expect(wrapper.text()).toContain('Date is unavailable')

    wrapper.unmount()
  })

  it('applies allowedStartDates to typed single dates', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        range: false,
        allowedStartDates: allowOnly('2026-01-12'),
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('Jan 13, 2026')
    await input.trigger('keydown', { key: 'Enter' })
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.text()).toContain('Date is unavailable')

    wrapper.unmount()
  })

  it('rejects typed ranges when the ordered start is unavailable', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        allowedStartDates: allowOnly('2026-01-13'),
        allowedEndDates: allowOnly('2026-01-19'),
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('Jan 19, 2026 - Jan 12, 2026')
    await input.trigger('keydown', { key: 'Enter' })
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.text()).toContain('One or more dates are unavailable')

    wrapper.unmount()
  })

  it('rejects typed ranges when the ordered end is unavailable', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        allowedStartDates: allowOnly('2026-01-12'),
        allowedEndDates: allowOnly('2026-01-18'),
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('Jan 12, 2026 - Jan 19, 2026')
    await input.trigger('keydown', { key: 'Enter' })
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.text()).toContain('One or more dates are unavailable')

    wrapper.unmount()
  })

  it('accepts reversed typed ranges when the ordered endpoints are allowed', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        allowedStartDates: allowOnly('2026-01-12'),
        allowedEndDates: allowOnly('2026-01-19'),
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('Jan 19, 2026 - Jan 12, 2026')
    await input.trigger('keydown', { key: 'Enter' })

    const emissions = wrapper.emitted('update:modelValue') ?? []
    const finalValue = emissions.at(-1)?.[0] as [Date | null, Date | null]

    expect(toLocalYmd(finalValue[0])).toBe('2026-01-12')
    expect(toLocalYmd(finalValue[1])).toBe('2026-01-19')

    wrapper.unmount()
  })

  it('keeps the first auto-apply range click as draft-only state in the input wrapper', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          autoApply: true,
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.vm.$nextTick()

      const draft = lastEmitted<AdvancedDateInputDraft<Date>>(
        wrapper,
        'update:draft',
      )

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('inputCommit')).toBeUndefined()
      expect(draft?.source).toBe('picker')
      expect(draft?.parseStatus).toBe('partial')
      expect(toLocalYmd(draft?.selection.start)).toBe('2026-01-20')
      expect(draft?.selection.end).toBeNull()

      wrapper.unmount()
    })
  })

  it('commits only after the second valid auto-apply range click in the input wrapper', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          autoApply: true,
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.find('[data-date="2026-01-23"]').trigger('click')
      await wrapper.vm.$nextTick()

      const value = lastEmitted<[Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )
      const payload = lastEmitted<AdvancedDateInputCommitPayload<Date>>(
        wrapper,
        'inputCommit',
      )

      expect(toLocalYmd(value?.[0])).toBe('2026-01-20')
      expect(toLocalYmd(value?.[1])).toBe('2026-01-23')
      expect(toLocalYmd(payload?.draft.selection.start)).toBe('2026-01-20')
      expect(toLocalYmd(payload?.draft.selection.end)).toBe('2026-01-23')
      expect(payload?.draft.parseStatus).toBe('complete')
      expect(payload?.draft.isDirty).toBe(false)
      expect(publicHandle(wrapper).isDirty).toBe(false)
      expect(publicHandle(wrapper).draft.isDirty).toBe(false)

      wrapper.unmount()
    })
  })

  it('emits typed partial ranges through text and draft state without committing the model', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    const input = rangeInput(wrapper, 'start')

    await input.setValue('Jan 20, 2026')
    await wrapper.vm.$nextTick()

    const text = lastEmitted<string>(wrapper, 'update:text')
    const draft = lastEmitted<AdvancedDateInputDraft<Date>>(
      wrapper,
      'update:draft',
    )

    expect(text).toBe('Jan 20, 2026')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(draft?.source).toBe('text')
    expect(draft?.parseStatus).toBe('partial')
    expect(toLocalYmd(draft?.selection.start)).toBe('2026-01-20')
    expect(draft?.selection.end).toBeNull()

    wrapper.unmount()
  })

  it('preserves a controlled draft text value on mount instead of replacing it with the committed model', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: [
          new Date('2026-01-12T00:00:00.000Z'),
          new Date('2026-01-19T00:00:00.000Z'),
        ],
        text: 'Jan 20, 2026',
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    const draft = lastEmitted<AdvancedDateInputDraft<Date>>(
      wrapper,
      'update:draft',
    )

    expect(wrapper.find('input').element.value).toBe('Jan 20, 2026')
    expect(wrapper.emitted('update:text')).toBeUndefined()
    expect(draft?.source).toBe('text')
    expect(draft?.parseStatus).toBe('partial')
    expect(toLocalYmd(draft?.selection.start)).toBe('2026-01-20')
    expect(draft?.selection.end).toBeNull()

    wrapper.unmount()
  })

  it('syncs an initial controlled draft text value into the picker selection on mount', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          text: 'Jan 20, 2026',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      expect(wrapper.find('[data-date="2026-01-20"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-12"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )

      wrapper.unmount()
    })
  })

  it('keeps controlled v-model:text in sync with picker-authored drafts', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          text: 'Jan 12, 2026 – Jan 19, 2026',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.vm.$nextTick()

      const partialText = lastEmitted<string>(wrapper, 'update:text')

      expect(partialText).toBe('Jan 20, 2026')

      await wrapper.setProps({ text: partialText })
      await wrapper.vm.$nextTick()

      expect(wrapper.find('input').element.value).toBe('Jan 20, 2026')
      expect(publicHandle(wrapper).draft.source).toBe('picker')
      expect(publicHandle(wrapper).draft.parseStatus).toBe('partial')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-20',
      )

      await wrapper.find('[data-date="2026-01-23"]').trigger('click')
      await wrapper.vm.$nextTick()

      const committedText = lastEmitted<string>(wrapper, 'update:text')
      const committedValue = lastEmitted<[Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )

      expect(committedText).toBe('Jan 20, 2026 – Jan 23, 2026')
      expect(toLocalYmd(committedValue?.[0])).toBe('2026-01-20')
      expect(toLocalYmd(committedValue?.[1])).toBe('2026-01-23')

      wrapper.unmount()
    })
  })

  it('treats committed controlled text as a mirror when modelValue changes', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          text: 'Jan 12, 2026 – Jan 19, 2026',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.setProps({
        modelValue: [
          new Date('2026-01-25T00:00:00.000Z'),
          new Date('2026-01-29T00:00:00.000Z'),
        ],
      })
      await wrapper.vm.$nextTick()
      await flushPromises()

      const text = lastEmitted<string>(wrapper, 'update:text')

      expect(text).toBe('Jan 25, 2026 – Jan 29, 2026')
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 25, 2026',
        end: 'Jan 29, 2026',
      })
      expect(publicHandle(wrapper).draft.source).toBe('picker')
      expect(publicHandle(wrapper).isDirty).toBe(false)
      expect(wrapper.find('[data-date="2026-01-25"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-12"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )

      wrapper.unmount()
    })
  })

  it('keeps an explicitly supplied controlled draft text authoritative across modelValue updates', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          text: 'Jan 12, 2026 – Jan 19, 2026',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const updateTextCount = wrapper.emitted('update:text')?.length ?? 0

      await wrapper.setProps({
        modelValue: [
          new Date('2026-01-25T00:00:00.000Z'),
          new Date('2026-01-29T00:00:00.000Z'),
        ],
        text: 'Jan 20, 2026',
      })
      await wrapper.vm.$nextTick()
      await flushPromises()
      await wrapper.vm.$nextTick()

      expect(wrapper.find('input').element.value).toBe('Jan 20, 2026')
      expect(wrapper.emitted('update:text')?.length ?? 0).toBe(updateTextCount)
      expect(publicHandle(wrapper).draft.source).toBe('text')
      expect(publicHandle(wrapper).draft.parseStatus).toBe('partial')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-20',
      )
      expect(publicHandle(wrapper).draft.selection.end).toBeNull()
      expect(wrapper.find('[data-date="2026-01-20"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-25"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )

      wrapper.unmount()
    })
  })

  it('keeps a controlled draft text authoritative when modelValue changes without a new text prop', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          text: 'Jan 20, 2026',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const updateTextCount = wrapper.emitted('update:text')?.length ?? 0

      await wrapper.setProps({
        modelValue: [
          new Date('2026-01-25T00:00:00.000Z'),
          new Date('2026-01-29T00:00:00.000Z'),
        ],
      })
      await wrapper.vm.$nextTick()
      await flushPromises()

      expect(wrapper.find('input').element.value).toBe('Jan 20, 2026')
      expect(wrapper.emitted('update:text')?.length ?? 0).toBe(updateTextCount)
      expect(publicHandle(wrapper).draft.source).toBe('text')
      expect(publicHandle(wrapper).draft.parseStatus).toBe('partial')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-20',
      )
      expect(publicHandle(wrapper).draft.selection.end).toBeNull()
      expect(wrapper.find('[data-date="2026-01-20"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-25"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )

      wrapper.unmount()
    })
  })

  it('keeps a controlled draft text authoritative when range changes without a new text prop', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: new Date('2026-01-12T00:00:00.000Z'),
          text: 'Jan 20, 2026',
          range: false,
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const updateTextCount = wrapper.emitted('update:text')?.length ?? 0

      await wrapper.setProps({
        range: true,
        modelValue: [
          new Date('2026-01-25T00:00:00.000Z'),
          new Date('2026-01-29T00:00:00.000Z'),
        ],
      })
      await wrapper.vm.$nextTick()
      await flushPromises()

      expect(wrapper.find('input').element.value).toBe('Jan 20, 2026')
      expect(wrapper.emitted('update:text')?.length ?? 0).toBe(updateTextCount)
      expect(publicHandle(wrapper).draft.source).toBe('text')
      expect(publicHandle(wrapper).draft.parseStatus).toBe('partial')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-20',
      )
      expect(publicHandle(wrapper).draft.selection.end).toBeNull()
      expect(wrapper.find('[data-date="2026-01-20"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-25"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )

      wrapper.unmount()
    })
  })

  it('re-syncs controlled text drafts into the picker when parser context changes', async () => {
    await runWithDesktopWidth(async () => {
      const initialParseInput = (value: string) => {
        return value === 'special' ? new Date('2026-01-20T00:00:00.000Z') : null
      }
      const updatedParseInput = (value: string) => {
        return value === 'special' ? new Date('2026-01-25T00:00:00.000Z') : null
      }
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: new Date('2026-01-12T00:00:00.000Z'),
          text: 'special',
          parseInput: initialParseInput,
          allowedStartDates: allowOnly('2026-01-20'),
          menu: true,
          range: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      expect(wrapper.find('[data-date="2026-01-20"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-12"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )

      await wrapper.setProps({
        parseInput: updatedParseInput,
        allowedStartDates: allowOnly('2026-01-25'),
      })
      await wrapper.vm.$nextTick()
      await flushPromises()

      const draft = lastEmitted<AdvancedDateInputDraft<Date>>(
        wrapper,
        'update:draft',
      )

      expect(wrapper.find('input').element.value).toBe('special')
      expect(toLocalYmd(draft?.selection.start)).toBe('2026-01-25')
      expect(draft?.availabilityStatus).toBe('available')
      expect(wrapper.find('[data-date="2026-01-25"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-20"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )

      wrapper.unmount()
    })
  })

  it('preserves an uncontrolled typed draft when modelValue changes mid-edit', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const input = rangeInput(wrapper, 'start')

      await input.setValue('Jan 20, 2026')
      await wrapper.vm.$nextTick()

      expect(rangeInput(wrapper, 'start').element.value).toBe('Jan 20, 2026')
      expect(publicHandle(wrapper).draft.source).toBe('text')
      expect(publicHandle(wrapper).draft.parseStatus).toBe('partial')

      const updateTextCount = wrapper.emitted('update:text')?.length ?? 0

      await wrapper.setProps({
        modelValue: [
          new Date('2026-01-25T00:00:00.000Z'),
          new Date('2026-01-29T00:00:00.000Z'),
        ],
      })
      await wrapper.vm.$nextTick()

      expect(rangeInput(wrapper, 'start').element.value).toBe('Jan 20, 2026')
      expect(wrapper.emitted('update:text')?.length ?? 0).toBe(updateTextCount)
      expect(wrapper.find('[data-date="2026-01-20"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-25"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-20',
      )
      expect(publicHandle(wrapper).draft.selection.end).toBeNull()

      wrapper.unmount()
    })
  })

  it('lets newly controlled text replace an uncontrolled typed draft', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await rangeInput(wrapper, 'start').setValue('Jan 20, 2026')
      await wrapper.setProps({ text: 'Jan 25, 2026' })
      await wrapper.vm.$nextTick()

      expect(rangeInput(wrapper, 'start').element.value).toBe('Jan 25, 2026')
      expect(publicHandle(wrapper).draft.source).toBe('text')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-25',
      )
      expect(wrapper.find('[data-date="2026-01-25"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-20"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )

      wrapper.unmount()
    })
  })

  it('returns to the committed mirror when controlled text is removed', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: new Date('2026-01-12T00:00:00.000Z'),
          text: 'Jan 20, 2026',
          range: false,
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.setProps({ text: undefined })
      await wrapper.vm.$nextTick()

      expect(wrapper.find('input').element.value).toBe('Jan 12, 2026')
      expect(publicHandle(wrapper).draft.source).toBe('picker')
      expect(publicHandle(wrapper).isDirty).toBe(false)

      await wrapper.find('input').setValue('Jan 25, 2026')
      await wrapper.setProps({
        modelValue: new Date('2026-01-30T00:00:00.000Z'),
      })
      await wrapper.vm.$nextTick()

      expect(wrapper.find('input').element.value).toBe('Jan 25, 2026')
      expect(publicHandle(wrapper).draft.source).toBe('text')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-25',
      )

      wrapper.unmount()
    })
  })

  it('emits invalid typed text through text and draft state without committing the model', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    const input = rangeInput(wrapper, 'start')

    await input.setValue('not a range')
    await wrapper.vm.$nextTick()

    const text = lastEmitted<string>(wrapper, 'update:text')
    const draft = lastEmitted<AdvancedDateInputDraft<Date>>(
      wrapper,
      'update:draft',
    )

    expect(text).toBe('not a range')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(draft?.source).toBe('text')
    expect(draft?.parseStatus).toBe('invalid')
    expect(draft?.selection.start).toBeNull()
    expect(draft?.selection.end).toBeNull()

    wrapper.unmount()
  })

  it('preserves the parsed start date for invalid range text with an invalid end', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('input').setValue('Jan 20, 2026 - foo')
      await wrapper.vm.$nextTick()

      const draft = lastEmitted<AdvancedDateInputDraft<Date>>(
        wrapper,
        'update:draft',
      )

      expect(draft?.parseStatus).toBe('invalid')
      expect(toLocalYmd(draft?.selection.start)).toBe('2026-01-20')
      expect(draft?.selection.end).toBeNull()
      expect(wrapper.find('[data-date="2026-01-20"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-12"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )

      wrapper.unmount()
    })
  })

  it('syncs valid typed drafts into the picker selection before submit or blur', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('input').setValue('Jan 20, 2026')
      await wrapper.vm.$nextTick()

      expect(wrapper.find('[data-date="2026-01-20"]').classes()).toContain(
        'v-advanced-date-picker__day--selected',
      )
      expect(wrapper.find('[data-date="2026-01-12"]').classes()).not.toContain(
        'v-advanced-date-picker__day--selected',
      )

      wrapper.unmount()
    })
  })

  it('keeps complete typed drafts pending after blur until commitInput runs', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        range: false,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('Jan 12, 2026')
    await input.trigger('blur')
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    const success = await publicHandle(wrapper).commitInput()
    const value = lastEmitted<Date | null>(wrapper, 'update:modelValue')

    expect(success).toBe(true)
    expect(value).toBeInstanceOf(Date)
    expect(toLocalYmd(value)).toBe('2026-01-12')

    wrapper.unmount()
  })

  it('treats a clean commitInput call as a no-op success', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: new Date('2026-01-12T00:00:00.000Z'),
        range: false,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    const success = await publicHandle(wrapper).commitInput()

    expect(success).toBe(true)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('inputCommit')).toBeUndefined()
    expect(wrapper.find('input').element.value).toBe('Jan 12, 2026')
    expect(publicHandle(wrapper).isDirty).toBe(false)

    wrapper.unmount()
  })

  it('normalizes equivalent typed ranges without emitting a redundant commit', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: [
          new Date('2026-01-20T00:00:00.000Z'),
          new Date('2026-01-23T00:00:00.000Z'),
        ],
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    await wrapper.find('input').setValue('Jan 23, 2026 - Jan 20, 2026')
    await wrapper.vm.$nextTick()

    const success = await publicHandle(wrapper).commitInput()

    expect(success).toBe(true)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('inputCommit')).toBeUndefined()
    expect(rangeInputValues(wrapper)).toEqual({
      start: 'Jan 20, 2026',
      end: 'Jan 23, 2026',
    })
    expect(publicHandle(wrapper).isDirty).toBe(false)

    wrapper.unmount()
  })

  it('blocks commitInput for incomplete drafts instead of reusing the committed model', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    await rangeInput(wrapper, 'start').setValue('Jan 20, 2026')
    await wrapper.vm.$nextTick()

    const success = await publicHandle(wrapper).commitInput()
    const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
      wrapper,
      'inputInvalid',
    )

    expect(success).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(payload?.reason).toBe('incomplete')
    expect(toLocalYmd(payload?.draft.selection.start)).toBe('2026-01-20')
    expect(payload?.draft.selection.end).toBeNull()
    expect(rangeInputValues(wrapper)).toEqual({
      start: 'Jan 20, 2026',
      end: '',
    })

    wrapper.unmount()
  })

  it('blocks commitInput for invalid drafts', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: [
          new Date('2026-01-12T00:00:00.000Z'),
          new Date('2026-01-19T00:00:00.000Z'),
        ],
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    await wrapper.find('input').setValue('not a range')
    await wrapper.vm.$nextTick()

    const success = await publicHandle(wrapper).commitInput()
    const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
      wrapper,
      'inputInvalid',
    )

    expect(success).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(payload?.reason).toBe('invalid')
    expect(payload?.draft.parseStatus).toBe('invalid')

    wrapper.unmount()
  })

  it('blocks commitInput for unavailable drafts', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: new Date('2026-01-12T00:00:00.000Z'),
        range: false,
        allowedStartDates: allowOnly('2026-01-12'),
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    await wrapper.find('input').setValue('Jan 13, 2026')
    await wrapper.vm.$nextTick()

    const success = await publicHandle(wrapper).commitInput()
    const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
      wrapper,
      'inputInvalid',
    )

    expect(success).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(payload?.reason).toBe('unavailable')
    expect(payload?.draft.availabilityStatus).toBe('unavailable')
    expect(toLocalYmd(payload?.draft.selection.start)).toBe('2026-01-13')

    wrapper.unmount()
  })

  it('surfaces picker-originated incomplete drafts on commitInput', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          autoApply: false,
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.vm.$nextTick()

      const success = await publicHandle(wrapper).commitInput()
      const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
        wrapper,
        'inputInvalid',
      )

      expect(success).toBe(false)
      expect(payload?.reason).toBe('incomplete')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(publicHandle(wrapper).errorMessages).toContain(
        'Enter a valid date range',
      )
      expect(publicHandle(wrapper).isValid).toBe(false)
      expect(wrapper.text()).toContain('Enter a valid date range')

      wrapper.unmount()
    })
  })

  it('returns picker-originated incomplete draft errors from the exposed validate API', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          autoApply: false,
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.vm.$nextTick()

      const messages = await publicHandle(wrapper).validate()
      await flushPromises()

      expect(messages).toEqual(['Enter a valid date range'])
      expect(wrapper.emitted('inputInvalid')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(publicHandle(wrapper).errorMessages).toContain(
        'Enter a valid date range',
      )
      expect(publicHandle(wrapper).isValid).toBe(false)
      expect(wrapper.text()).toContain('Enter a valid date range')

      wrapper.unmount()
    })
  })

  it('revalidates picker drafts when availability constraints change before commitInput', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          autoApply: false,
          menu: true,
          range: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-12"]').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.setProps({
        allowedStartDates: allowOnly('2026-01-13'),
      })
      await wrapper.vm.$nextTick()

      const draft = lastEmitted<AdvancedDateInputDraft<Date>>(
        wrapper,
        'update:draft',
      )
      const validationMessages = await publicHandle(wrapper).validate()
      const success = await publicHandle(wrapper).commitInput()
      const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
        wrapper,
        'inputInvalid',
      )

      expect(draft?.availabilityStatus).toBe('unavailable')
      expect(publicHandle(wrapper).draft.availabilityStatus).toBe('unavailable')
      expect(validationMessages).toEqual(['Date is unavailable'])
      expect(success).toBe(false)
      expect(payload?.reason).toBe('unavailable')
      expect(toLocalYmd(payload?.draft.selection.start)).toBe('2026-01-12')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(publicHandle(wrapper).errorMessages).toContain(
        'Date is unavailable',
      )
      expect(publicHandle(wrapper).isValid).toBe(false)
      expect(wrapper.text()).toContain('Date is unavailable')

      wrapper.unmount()
    })
  })

  it('runs field rules through the exposed validate and commit API', async () => {
    const requiredRule = vi.fn((value: string) => !!value || 'Required')
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        range: false,
        rules: [requiredRule],
      },
      attachTo: document.body,
    })

    const messages = await publicHandle(wrapper).validate()
    await flushPromises()

    expect(messages).toEqual(['Required'])
    expect(publicHandle(wrapper).errorMessages).toContain('Required')

    const success = await publicHandle(wrapper).commitInput()
    const payload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
      wrapper,
      'inputInvalid',
    )

    expect(success).toBe(false)
    expect(payload?.reason).toBe('rule')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    wrapper.unmount()
  })

  it('keeps the public validity API nullable while pristine and after resetValidation', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        range: false,
      },
      attachTo: document.body,
    })

    expect(publicHandle(wrapper).isPristine).toBe(true)
    expect(publicHandle(wrapper).isValid).toBeNull()

    const input = wrapper.find('input')

    await input.setValue('not a date')
    await input.trigger('blur')
    await flushPromises()

    expect(publicHandle(wrapper).isPristine).toBe(false)
    expect(publicHandle(wrapper).isValid).toBe(false)

    await publicHandle(wrapper).resetValidation()
    await flushPromises()

    expect(publicHandle(wrapper).errorMessages).toEqual([])
    expect(publicHandle(wrapper).isPristine).toBe(true)
    expect(publicHandle(wrapper).isValid).toBeNull()

    wrapper.unmount()
  })

  it('clears dirty state immediately after a successful commitInput before props round-trip', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: [
          new Date('2026-01-12T00:00:00.000Z'),
          new Date('2026-01-19T00:00:00.000Z'),
        ],
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    await wrapper.find('input').setValue('Jan 20, 2026 - Jan 23, 2026')
    await wrapper.vm.$nextTick()

    const success = await publicHandle(wrapper).commitInput()
    const payload = lastEmitted<AdvancedDateInputCommitPayload<Date>>(
      wrapper,
      'inputCommit',
    )

    expect(success).toBe(true)
    expect(payload?.draft.isDirty).toBe(false)
    expect(publicHandle(wrapper).isDirty).toBe(false)
    expect(publicHandle(wrapper).draft.isDirty).toBe(false)

    wrapper.unmount()
  })

  it('awaits async field rules in the exposed validate API', async () => {
    const asyncRule = vi.fn(async (value: string) => {
      return value ? true : 'Async required'
    })
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: null,
        range: false,
        rules: [asyncRule],
      },
      attachTo: document.body,
    })

    const messages = await publicHandle(wrapper).validate()
    await flushPromises()

    expect(messages).toEqual(['Async required'])
    expect(publicHandle(wrapper).errorMessages).toContain('Async required')

    wrapper.unmount()
  })

  it("restores the last committed value when closeDraftStrategy is 'revert'", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          closeDraftStrategy: 'revert',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      wrapper
        .findComponent({ name: 'VMenu' })
        .vm.$emit('update:modelValue', false)
      await wrapper.vm.$nextTick()

      const payload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 12, 2026',
        end: 'Jan 19, 2026',
      })
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(payload?.reason).toBe('dismiss')
      expect(payload?.strategy).toBe('revert')
      expect(payload?.outcome).toBe('closed')
      expect(toLocalYmd(payload?.draft.selection.start)).toBe('2026-01-20')
      expect(payload?.draft.selection.end).toBeNull()
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-12',
      )
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.end)).toBe(
        '2026-01-19',
      )

      wrapper.unmount()
    })
  })

  it("lets closeDraftStrategy 'revert' discard a complete typed draft after blur", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: new Date('2026-01-12T00:00:00.000Z'),
          closeDraftStrategy: 'revert',
          menu: true,
          range: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const input = wrapper.find('input')

      await input.setValue('Jan 20, 2026')
      await input.trigger('blur')
      await flushPromises()

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()

      wrapper
        .findComponent({ name: 'VMenu' })
        .vm.$emit('update:modelValue', false)
      await wrapper.vm.$nextTick()
      await flushPromises()

      const payload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(wrapper.find('input').element.value).toBe('Jan 12, 2026')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(payload?.reason).toBe('dismiss')
      expect(payload?.strategy).toBe('revert')
      expect(payload?.outcome).toBe('closed')
      expect(payload?.draft.source).toBe('text')
      expect(payload?.draft.parseStatus).toBe('complete')
      expect(toLocalYmd(payload?.draft.selection.start)).toBe('2026-01-20')

      wrapper.unmount()
    })
  })

  it("keeps partial draft state across close and reopen when closeDraftStrategy is 'preserve'", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          closeDraftStrategy: 'preserve',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      wrapper
        .findComponent({ name: 'VMenu' })
        .vm.$emit('update:modelValue', false)
      await wrapper.vm.$nextTick()
      await flushPromises()

      await rangeInput(wrapper, 'start').trigger('click')
      await wrapper.vm.$nextTick()

      const payload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 20, 2026',
        end: '',
      })
      expect(payload?.strategy).toBe('preserve')
      expect(payload?.outcome).toBe('closed')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-20',
      )
      expect(publicHandle(wrapper).draft.selection.end).toBeNull()
      expect(wrapper.emitted('update:menu')).toEqual([[false], [true]])

      wrapper.unmount()
    })
  })

  it("lets closeDraftStrategy 'preserve' keep a complete typed draft after blur", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: new Date('2026-01-12T00:00:00.000Z'),
          closeDraftStrategy: 'preserve',
          menu: true,
          range: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      const input = wrapper.find('input')

      await input.setValue('Jan 20, 2026')
      await input.trigger('blur')
      await flushPromises()

      wrapper
        .findComponent({ name: 'VMenu' })
        .vm.$emit('update:modelValue', false)
      await wrapper.vm.$nextTick()
      await flushPromises()

      wrapper
        .findComponent({ name: 'VTextField' })
        .vm.$emit('click:control', new MouseEvent('click'))
      await wrapper.vm.$nextTick()

      const payload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.find('input').element.value).toBe('Jan 20, 2026')
      expect(payload?.strategy).toBe('preserve')
      expect(payload?.outcome).toBe('closed')
      expect(payload?.draft.source).toBe('text')
      expect(payload?.draft.parseStatus).toBe('complete')
      expect(toLocalYmd(publicHandle(wrapper).draft.selection.start)).toBe(
        '2026-01-20',
      )
      expect(wrapper.emitted('update:menu')).toEqual([[false], [true]])

      wrapper.unmount()
    })
  })

  it("blocks overlay close for incomplete drafts when closeDraftStrategy is 'commit'", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          autoApply: false,
          closeDraftStrategy: 'commit',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      wrapper
        .findComponent({ name: 'VMenu' })
        .vm.$emit('update:modelValue', false)
      await wrapper.vm.$nextTick()
      await flushPromises()

      const invalidPayload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
        wrapper,
        'inputInvalid',
      )
      const closePayload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')).toBeUndefined()
      expect(invalidPayload?.reason).toBe('incomplete')
      expect(closePayload?.strategy).toBe('commit')
      expect(closePayload?.outcome).toBe('blocked')
      expect(wrapper.find('input').element.value).toBe('Jan 20, 2026')
      expect(publicHandle(wrapper).errorMessages).toContain(
        'Enter a valid date range',
      )
      expect(publicHandle(wrapper).isValid).toBe(false)
      expect(wrapper.text()).toContain('Enter a valid date range')

      wrapper.unmount()
    })
  })

  it("blocks closeDraftStrategy 'commit' when a picker draft becomes unavailable before dismiss", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: null,
          autoApply: false,
          closeDraftStrategy: 'commit',
          menu: true,
          range: false,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-12"]').trigger('click')
      await wrapper.vm.$nextTick()

      await wrapper.setProps({
        allowedStartDates: allowOnly('2026-01-13'),
      })
      await wrapper.vm.$nextTick()

      wrapper
        .findComponent({ name: 'VMenu' })
        .vm.$emit('update:modelValue', false)
      await wrapper.vm.$nextTick()
      await flushPromises()

      const invalidPayload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
        wrapper,
        'inputInvalid',
      )
      const closePayload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(publicHandle(wrapper).draft.availabilityStatus).toBe('unavailable')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:menu')).toBeUndefined()
      expect(invalidPayload?.reason).toBe('unavailable')
      expect(closePayload?.strategy).toBe('commit')
      expect(closePayload?.outcome).toBe('blocked')
      expect(wrapper.find('input').element.value).toBe('Jan 12, 2026')

      wrapper.unmount()
    })
  })

  it("lets the picker Cancel action discard the draft even when closeDraftStrategy is 'commit'", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          autoApply: false,
          closeDraftStrategy: 'commit',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.vm.$nextTick()

      const cancelButton = wrapper
        .findAll('button')
        .find((button) => button.text() === 'Cancel')

      expect(cancelButton).toBeDefined()

      await cancelButton!.trigger('click')
      await wrapper.vm.$nextTick()
      await flushPromises()

      const closePayload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 12, 2026',
        end: 'Jan 19, 2026',
      })
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('inputCommit')).toBeUndefined()
      expect(wrapper.emitted('inputInvalid')).toBeUndefined()
      expect(wrapper.emitted('cancel')?.length).toBe(1)
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
      expect(closePayload?.reason).toBe('cancel')
      expect(closePayload?.strategy).toBe('revert')
      expect(closePayload?.outcome).toBe('closed')
      expect(toLocalYmd(closePayload?.draft.selection.start)).toBe('2026-01-20')
      expect(closePayload?.draft.selection.end).toBeNull()

      wrapper.unmount()
    })
  })

  it('re-emits cancel when Escape closes the picker', async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.vm.$nextTick()

      const picker = wrapper.findComponent({ name: 'VAdvancedDatePicker' })
      const onEscapeKey = picker.props('onEscapeKey') as
        | (() => void)
        | undefined

      onEscapeKey?.()
      picker.vm.$emit('cancel')
      await wrapper.vm.$nextTick()
      await flushPromises()

      const closePayload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(wrapper.emitted('cancel')?.length).toBe(1)
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])
      expect(closePayload?.reason).toBe('escape')
      expect(closePayload?.strategy).toBe('revert')
      expect(closePayload?.outcome).toBe('closed')
      expect(rangeInputValues(wrapper)).toEqual({
        start: 'Jan 12, 2026',
        end: 'Jan 19, 2026',
      })

      wrapper.unmount()
    })
  })

  it("does not emit cancel when Escape is blocked by closeDraftStrategy='commit'", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          autoApply: false,
          closeDraftStrategy: 'commit',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.vm.$nextTick()

      const picker = wrapper.findComponent({ name: 'VAdvancedDatePicker' })
      const onEscapeKey = picker.props('onEscapeKey') as
        | (() => void)
        | undefined

      onEscapeKey?.()
      picker.vm.$emit('cancel')
      await wrapper.vm.$nextTick()
      await flushPromises()

      const invalidPayload = lastEmitted<AdvancedDateInputInvalidPayload<Date>>(
        wrapper,
        'inputInvalid',
      )
      const closePayload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(wrapper.emitted('cancel')).toBeUndefined()
      expect(wrapper.emitted('update:menu')).toBeUndefined()
      expect(invalidPayload?.reason).toBe('incomplete')
      expect(closePayload?.reason).toBe('escape')
      expect(closePayload?.strategy).toBe('commit')
      expect(closePayload?.outcome).toBe('blocked')

      wrapper.unmount()
    })
  })

  it("does not emit cancel when Escape successfully commits with closeDraftStrategy='commit'", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          closeDraftStrategy: 'commit',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.find('[data-date="2026-01-23"]').trigger('click')
      await wrapper.vm.$nextTick()

      const picker = wrapper.findComponent({ name: 'VAdvancedDatePicker' })
      const onEscapeKey = picker.props('onEscapeKey') as
        | (() => void)
        | undefined

      onEscapeKey?.()
      picker.vm.$emit('cancel')
      await wrapper.vm.$nextTick()
      await flushPromises()

      const value = lastEmitted<[Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )
      const commitPayload = lastEmitted<AdvancedDateInputCommitPayload<Date>>(
        wrapper,
        'inputCommit',
      )
      const closePayload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(wrapper.emitted('cancel')).toBeUndefined()
      expect(toLocalYmd(value?.[0])).toBe('2026-01-20')
      expect(toLocalYmd(value?.[1])).toBe('2026-01-23')
      expect(closePayload?.reason).toBe('escape')
      expect(closePayload?.strategy).toBe('commit')
      expect(closePayload?.outcome).toBe('closed')
      expect(toLocalYmd(commitPayload?.draft.selection.start)).toBe(
        '2026-01-20',
      )
      expect(toLocalYmd(commitPayload?.draft.selection.end)).toBe('2026-01-23')
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])

      wrapper.unmount()
    })
  })

  it("commits and closes overlay-driven dismissals when closeDraftStrategy is 'commit' and the draft is complete", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          closeDraftStrategy: 'commit',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      await wrapper.find('[data-date="2026-01-20"]').trigger('click')
      await wrapper.find('[data-date="2026-01-23"]').trigger('click')
      await wrapper.vm.$nextTick()
      wrapper
        .findComponent({ name: 'VMenu' })
        .vm.$emit('update:modelValue', false)
      await wrapper.vm.$nextTick()
      await flushPromises()

      const value = lastEmitted<[Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )
      const commitPayload = lastEmitted<AdvancedDateInputCommitPayload<Date>>(
        wrapper,
        'inputCommit',
      )
      const closePayload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(toLocalYmd(value?.[0])).toBe('2026-01-20')
      expect(toLocalYmd(value?.[1])).toBe('2026-01-23')
      expect(closePayload?.strategy).toBe('commit')
      expect(closePayload?.outcome).toBe('closed')
      expect(toLocalYmd(commitPayload?.draft.selection.start)).toBe(
        '2026-01-20',
      )
      expect(toLocalYmd(commitPayload?.draft.selection.end)).toBe('2026-01-23')
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])

      wrapper.unmount()
    })
  })

  it("closes untouched overlays with closeDraftStrategy='commit' without emitting a redundant commit", async () => {
    await runWithDesktopWidth(async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: [
            new Date('2026-01-12T00:00:00.000Z'),
            new Date('2026-01-19T00:00:00.000Z'),
          ],
          closeDraftStrategy: 'commit',
          menu: true,
          month: 0,
          year: 2026,
        },
        attachTo: document.body,
        global: {
          stubs: {
            VMenu: menuStub,
          },
        },
      })

      wrapper
        .findComponent({ name: 'VMenu' })
        .vm.$emit('update:modelValue', false)
      await wrapper.vm.$nextTick()
      await flushPromises()

      const closePayload = lastEmitted<AdvancedDateInputClosePayload<Date>>(
        wrapper,
        'draftClose',
      )

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('inputCommit')).toBeUndefined()
      expect(closePayload?.strategy).toBe('commit')
      expect(closePayload?.outcome).toBe('closed')
      expect(wrapper.emitted('update:menu')?.at(-1)).toEqual([false])

      wrapper.unmount()
    })
  })

  it('clears typed errors and restores the formatted value when inputReadonly is enabled later', async () => {
    const wrapper = render(VAdvancedDateInput, {
      props: {
        modelValue: new Date('2026-01-12T00:00:00.000Z'),
        inputReadonly: false,
        range: false,
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')

    await input.setValue('not a date')
    await input.trigger('blur')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Enter a valid date')

    await wrapper.setProps({ inputReadonly: true })
    await wrapper.vm.$nextTick()

    // Vuetify keeps the old message in the DOM during its leave transition.
    await vi.waitFor(() => {
      expect(wrapper.text()).not.toContain('Enter a valid date')
    })
    expect(wrapper.find('input').attributes('readonly')).toBeDefined()
    expect(wrapper.find('input').element.value).toBe('Jan 12, 2026')

    wrapper.unmount()
  })

  for (const propName of ['readonly', 'inputReadonly', 'disabled'] as const) {
    it(`renders the committed text on mount when ${propName} is already true`, async () => {
      const wrapper = render(VAdvancedDateInput, {
        props: {
          modelValue: new Date('2026-01-12T00:00:00.000Z'),
          text: 'Jan 20, 2026',
          range: false,
          [propName]: true,
        },
        attachTo: document.body,
      })

      const text = lastEmitted<string>(wrapper, 'update:text')

      expect(wrapper.find('input').element.value).toBe('Jan 12, 2026')
      expect(text).toBe('Jan 12, 2026')
      expect(publicHandle(wrapper).draft.source).toBe('picker')
      expect(publicHandle(wrapper).isDirty).toBe(false)
      expect(publicHandle(wrapper).draft.parseStatus).toBe('complete')

      wrapper.unmount()
    })
  }
})
