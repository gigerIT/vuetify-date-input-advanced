import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aliases as mdAliases, md } from 'vuetify/iconsets/md'
import { aliases as mdiAliases, mdi as mdiClassSet } from 'vuetify/iconsets/mdi'
import {
  aliases as mdiSvgAliases,
  mdi as mdiSvgSet,
} from 'vuetify/iconsets/mdi-svg'

import { VAdvancedDatePicker } from '@/components/VAdvancedDatePicker'

import { render, renderWithVuetify } from '../render'

const pickerIconCases = [
  {
    name: 'Material Icons',
    vuetify: {
      icons: {
        defaultSet: 'md',
        aliases: mdAliases,
        sets: { md },
      },
    },
    assertIcons: (wrapper: ReturnType<typeof render>) => {
      const previousButton = wrapper.find('button[aria-label="Previous month"]')
      const nextButton = wrapper.find('button[aria-label="Next month"]')

      expect(previousButton.html()).toContain('material-icons')
      expect(previousButton.text()).toContain('chevron_left')
      expect(nextButton.html()).toContain('material-icons')
      expect(nextButton.text()).toContain('chevron_right')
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
    assertIcons: (wrapper: ReturnType<typeof render>) => {
      const previousButton = wrapper.find('button[aria-label="Previous month"]')
      const nextButton = wrapper.find('button[aria-label="Next month"]')

      expect(previousButton.html()).toContain('mdi-chevron-left')
      expect(nextButton.html()).toContain('mdi-chevron-right')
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
    assertIcons: (wrapper: ReturnType<typeof render>) => {
      const previousButton = wrapper.find('button[aria-label="Previous month"]')
      const nextButton = wrapper.find('button[aria-label="Next month"]')

      expect(previousButton.find('svg.v-icon__svg').exists()).toBe(true)
      expect(nextButton.find('svg.v-icon__svg').exists()).toBe(true)
    },
  },
] as const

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

async function runWithWindowWidth(
  callback: () => Promise<void> | void,
  width = 375,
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

describe('VAdvancedDatePicker', () => {
  it('renders the picker root as an elevated card by default', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
      },
    })

    const picker = wrapper.get('.v-advanced-date-picker')

    expect(picker.classes()).toContain('v-card')
    expect(picker.classes()).toContain('v-card--variant-elevated')
    expect(picker.classes()).toContain('elevation-2')
  })

  it('applies outlined variant and explicit elevation on the picker root', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        variant: 'outlined',
        elevation: 4,
      },
    })

    const picker = wrapper.get('.v-advanced-date-picker')

    expect(picker.classes()).toContain('v-card--variant-outlined')
    expect(picker.classes()).toContain('elevation-4')
  })

  it('applies text variant on the picker root', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        variant: 'text',
      },
    })

    expect(wrapper.get('.v-advanced-date-picker').classes()).toContain(
      'v-card--variant-text',
    )
  })

  it('hides the optional picker title by default', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
      },
    })

    expect(wrapper.find('.v-advanced-date-picker__title').exists()).toBe(false)
  })

  it('hides the optional picker title when blank after trimming', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        title: '   ',
      },
    })

    expect(wrapper.find('.v-advanced-date-picker__title').exists()).toBe(false)
  })

  it('renders the optional picker title when provided', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        range: false,
        title: 'Departure Date',
      },
    })

    expect(wrapper.find('.v-advanced-date-picker__title').text()).toBe(
      'Departure Date',
    )
  })

  it('renders the header slot between the title and the calendar body', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        title: 'Travel dates',
      },
      slots: {
        header: '<label class="one-way">One way</label>',
      },
    })

    const header = wrapper.get('.v-advanced-date-picker__header')

    expect(header.find('.one-way').exists()).toBe(true)
    expect(header.element.previousElementSibling?.classList).toContain(
      'v-advanced-date-picker__title',
    )
    expect(header.element.nextElementSibling?.classList).toContain(
      'v-advanced-date-picker__body',
    )
    expect(wrapper.find('.v-advanced-date-picker__actions').exists()).toBe(
      false,
    )
  })

  it('omits the header wrapper without a header slot', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
      },
    })

    expect(wrapper.find('.v-advanced-date-picker__header').exists()).toBe(false)
  })

  it('switches between start, end, and base titles while selecting a range', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        title: 'Travel dates',
        titleStartDate: 'Departure Date',
        titleEndDate: 'Return Date',
      },
    })

    expect(wrapper.find('.v-advanced-date-picker__title').text()).toBe(
      'Departure Date',
    )

    await wrapper.find('[data-date="2026-01-02"]').trigger('click')

    expect(wrapper.find('.v-advanced-date-picker__title').text()).toBe(
      'Return Date',
    )

    await wrapper.find('[data-date="2026-01-07"]').trigger('click')

    expect(wrapper.find('.v-advanced-date-picker__title').text()).toBe(
      'Travel dates',
    )
  })

  it('falls back to the base title when a range phase title is missing', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        title: 'Travel dates',
        titleStartDate: 'Departure Date',
      },
    })

    expect(wrapper.find('.v-advanced-date-picker__title').text()).toBe(
      'Departure Date',
    )

    await wrapper.find('[data-date="2026-01-02"]').trigger('click')

    expect(wrapper.find('.v-advanced-date-picker__title').text()).toBe(
      'Travel dates',
    )
  })

  it.each(pickerIconCases)(
    'renders default navigation icons with $name',
    ({ vuetify, assertIcons }) => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          month: 0,
          year: 2026,
        },
        vuetify,
      })

      assertIcons(wrapper)
    },
  )

  it('accepts prefixed icon-set strings for navigation overrides', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        prevIcon: 'mdi:mdi-minus',
        nextIcon: 'mdi:mdi-plus',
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

    expect(
      wrapper.find('button[aria-label="Previous month"]').html(),
    ).toContain('mdi-minus')
    expect(wrapper.find('button[aria-label="Next month"]').html()).toContain(
      'mdi-plus',
    )
  })

  it('renders a windowed month list in standalone mobile inline mode', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          months: 2,
          mobilePresentation: 'inline',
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

  it('renders a windowed month list in standalone mobile fullscreen mode', async () => {
    const originalWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })
    window.dispatchEvent(new Event('resize'))

    let wrapper: ReturnType<typeof render> | null = null

    try {
      wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          months: 2,
          mobilePresentation: 'fullscreen',
        },
        attachTo: document.body,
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

  it('limits standalone mobile fullscreen rendering to constrained hard bounds', async () => {
    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          range: false,
          month: 0,
          year: 2026,
          months: 2,
          min: new Date('2026-01-10'),
          max: new Date('2026-02-10'),
          mobilePresentation: 'fullscreen',
        },
        attachTo: document.body,
      })

      try {
        await wrapper.vm.$nextTick()

        expect(monthLabels(wrapper)).toEqual(['January 2026', 'February 2026'])
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('pairs months by calendar in the fullscreen dialog on tablets only', async () => {
    const props = {
      modelValue: null,
      range: false,
      month: 2,
      year: 2026,
      months: 2,
      min: new Date(2026, 2, 1),
      mobilePresentation: 'fullscreen',
    }
    const paired = '.v-advanced-date-picker__months-track--paired'

    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, { props })
      expect(wrapper.find(paired).exists()).toBe(true)
      const months = wrapper.findAll('.v-advanced-date-picker__month')
      expect(
        months
          .slice(0, 4)
          .map((month) => [
            month.attributes('data-month'),
            month.classes('v-advanced-date-picker__month--second'),
          ]),
      ).toEqual([
        ['2026-03-01', false],
        ['2026-04-01', true],
        ['2026-05-01', false],
        ['2026-06-01', true],
      ])
      expect(
        wrapper.find('.v-advanced-date-picker__month--lone').exists(),
      ).toBe(false)

      await wrapper.setProps({ months: 1 })
      expect(wrapper.find(paired).exists()).toBe(false)
      wrapper.unmount()
    }, 820)

    await runWithWindowWidth(() => {
      const wrapper = render(VAdvancedDatePicker, { props })
      expect(wrapper.find(paired).exists()).toBe(false)
      wrapper.unmount()
    })
  })

  it('keeps the second month of the top row as the displayed month', async () => {
    // Two months per row, 376px high, with the 24px gap between the rows.
    const offsetTop = vi
      .spyOn(HTMLElement.prototype, 'offsetTop', 'get')
      .mockImplementation(function (this: HTMLElement) {
        const [year, month] = (this.dataset.month ?? '').split('-').map(Number)
        return year ? ((year - 2026) * 6 + Math.ceil(month / 2)) * 400 : 0
      })
    const offsetHeight = vi
      .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockReturnValue(376)

    try {
      await runWithWindowWidth(async () => {
        const wrapper = render(VAdvancedDatePicker, {
          props: {
            modelValue: null,
            range: false,
            month: 3,
            year: 2026,
            months: 2,
            min: new Date(2026, 0, 1),
            mobilePresentation: 'fullscreen',
          },
          attachTo: document.body,
        })
        const container = wrapper.get('.v-advanced-date-picker__months')
        const scrollTo = async (top: number) => {
          container.element.scrollTop = top
          await container.trigger('scroll')
          await new Promise((resolve) => requestAnimationFrame(resolve))
          await wrapper.vm.$nextTick()
        }

        await scrollTo(805)
        expect(wrapper.emitted('update:month')).toBeUndefined()

        await scrollTo(1205)
        expect(wrapper.emitted('update:month')?.at(-1)).toEqual([4])
        wrapper.unmount()
      }, 820)
    } finally {
      offsetTop.mockRestore()
      offsetHeight.mockRestore()
    }
  })

  describe('in a measured fullscreen month list', () => {
    const padding = 18
    const gap = 24
    const track = '.v-advanced-date-picker__months-track'
    let listHeight = 0
    const scrollTops = new WeakMap<Element, number>()

    const isList = (element: Element) =>
      element.matches('.v-advanced-date-picker__months--mobile-scroll')
    const heights = new Map<string, number>()
    const weeksHeight = (month: HTMLElement) => {
      const key = month.dataset.month!
      if (!heights.has(key))
        heights.set(
          key,
          90 +
            month.querySelectorAll('.v-advanced-date-picker__week').length * 44,
        )
      return heights.get(key)!
    }

    // The rows of the track, as the grid lays them out: one calendar month has
    // a fixed column there.
    function layOut(list: Element) {
      const paired = !!list.querySelector(`${track}--paired`)
      const places = new Map<Element, { top: number; height: number }>()
      let row: HTMLElement[] = []
      let bottom = padding - gap
      const close = () => {
        if (!row.length) return
        const height = Math.max(...row.map(weeksHeight))
        row.forEach((month) => places.set(month, { top: bottom + gap, height }))
        bottom += gap + height
        row = []
      }
      list
        .querySelectorAll<HTMLElement>('.v-advanced-date-picker__month')
        .forEach((month) => {
          if (
            !paired ||
            !month.matches('.v-advanced-date-picker__month--second')
          )
            close()
          row.push(month)
        })
      close()
      return { places, height: Math.max(bottom + padding, listHeight) }
    }

    function stub(
      name: 'clientHeight' | 'offsetTop' | 'offsetHeight' | 'scrollHeight',
      read: (element: HTMLElement) => number,
    ) {
      vi.spyOn(
        (name.startsWith('offset')
          ? HTMLElement.prototype
          : Element.prototype) as HTMLElement,
        name as 'offsetTop',
        'get',
      ).mockImplementation(function (this: HTMLElement) {
        return read(this)
      })
    }

    beforeEach(() => {
      vi.stubGlobal('requestAnimationFrame', (callback: () => void) =>
        setTimeout(callback),
      )
      const place = (element: HTMLElement) => {
        if (!element.matches('.v-advanced-date-picker__month')) return
        const list = element.closest<HTMLElement>(
          '.v-advanced-date-picker__months--mobile-scroll',
        )
        return list ? layOut(list).places.get(element) : undefined
      }
      stub('clientHeight', (element) => (isList(element) ? listHeight : 0))
      stub('scrollHeight', (element) =>
        isList(element) ? layOut(element).height : 0,
      )
      stub('offsetTop', (element) => place(element)?.top ?? 0)
      stub('offsetHeight', (element) => place(element)?.height ?? 0)

      // Like a browser, clamp the position and report each change of it.
      const clamp = (list: Element, top: number) =>
        Math.min(Math.max(top, 0), layOut(list).height - listHeight)
      vi.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(
        function (this: Element) {
          return isList(this) ? clamp(this, scrollTops.get(this) ?? 0) : 0
        },
      )
      vi.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(
        function (this: Element, value: number) {
          if (!isList(this)) return
          const top = clamp(this, value)
          if (top === scrollTops.get(this)) return
          scrollTops.set(this, top)
          this.dispatchEvent(new Event('scroll'))
        },
      )
    })

    afterEach(() => {
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    })

    async function open(props = {}) {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          month: 0,
          year: 2026,
          months: 2,
          mobilePresentation: 'fullscreen',
          ...props,
        },
        attachTo: document.body,
      })
      const list = wrapper.get<HTMLElement>(
        '.v-advanced-date-picker__months',
      ).element
      const months = () =>
        wrapper
          .findAll<HTMLElement>('.v-advanced-date-picker__month')
          .map(({ element }) => element)
      const state = () => ({
        months: months().map((month) => month.dataset.month),
        top: list.scrollTop,
      })
      const frames = async (count: number) => {
        for (let index = 0; index < count; index++) {
          await new Promise((resolve) => requestAnimationFrame(resolve))
          await wrapper.vm.$nextTick()
        }
      }
      const leading = () =>
        months().find(
          (month) => month.offsetTop + month.offsetHeight > list.scrollTop + 1,
        )?.dataset.month
      const expectRest = async () => {
        await frames(6)
        const before = state()
        await frames(4)
        expect(state()).toEqual(before)
      }
      return { wrapper, list, months, leading, expectRest }
    }

    it.each([
      [375, 736],
      [600, 1386],
      [600, 1836],
      [600, 2336],
      [820, 1116],
      [820, 1302],
      [820, 1856],
      [820, 2336],
      [820, 3600],
    ])(
      'fills once and keeps its place at %ipx, %ipx high',
      async (width, height) => {
        listHeight = height
        await runWithWindowWidth(async () => {
          const { wrapper, list, leading, expectRest } = await open()
          await expectRest()
          expect(leading()).toBe('2026-01-01')

          for (const direction of [1, 1, 1, 1, -1, -1, -1, -1, -1, -1]) {
            const from = list.scrollTop
            // Less than the distance at which the list loads more.
            const step = Math.round(direction * height * 0.4)
            list.scrollTop += step
            expect(list.scrollTop).toBe(from + step)
            const month = leading()
            await expectRest()
            expect(leading()).toBe(month)
          }
          wrapper.unmount()
        }, width)
      },
    )

    it.each([
      [375, 736],
      [820, 1116],
    ])(
      'renders no more than ten rows at %ipx, %ipx high',
      async (width, height) => {
        listHeight = height
        await runWithWindowWidth(async () => {
          const { wrapper, list, months, expectRest } = await open()
          const columns = width < 768 ? 1 : 2
          for (const direction of [0, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1]) {
            list.scrollTop += direction * 700
            await expectRest()
            expect(months().length).toBeLessThanOrEqual(10 * columns)
          }
          wrapper.unmount()
        }, width)
      },
    )

    it.each([
      ['last', { max: new Date(2026, 0, 31) }],
      ['first', { min: new Date(2026, 0, 1) }],
      ['only', { min: new Date(2026, 0, 1), max: new Date(2026, 0, 31) }],
    ])('rests on a tall screen at the %s month', async (_name, props) => {
      listHeight = 2336
      await runWithWindowWidth(async () => {
        const { wrapper, months, expectRest } = await open(props)
        await expectRest()
        expect(months().map((month) => month.dataset.month)).toContain(
          '2026-01-01',
        )
        wrapper.unmount()
      }, 600)
    })
  })

  it('centres a paired month whose neighbour has no selectable date', async () => {
    await runWithWindowWidth(() => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          range: false,
          month: 2,
          year: 2026,
          months: 2,
          min: new Date(2026, 2, 1),
          max: new Date(2026, 9, 31),
          allowedDates: (date: unknown) =>
            [2, 7, 8, 9].includes((date as Date).getMonth()),
          mobilePresentation: 'fullscreen',
        },
      })
      expect(
        wrapper
          .findAll('.v-advanced-date-picker__month--lone')
          .map((month) => month.attributes('data-month')),
      ).toEqual(['2026-03-01', '2026-08-01'])
      wrapper.unmount()
    }, 820)
  })

  it('skips unavailable months in standalone mobile fullscreen rendering', async () => {
    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          range: false,
          month: 1,
          year: 2026,
          months: 1,
          allowedDates: allowOnly('2026-02-10', '2026-04-10'),
          mobilePresentation: 'fullscreen',
        },
        attachTo: document.body,
      })

      try {
        await wrapper.vm.$nextTick()

        expect(monthLabels(wrapper)).toEqual(['February 2026', 'April 2026'])
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('rebuilds standalone mobile fullscreen months after a draft range selection narrows later options', async () => {
    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          month: 0,
          year: 2026,
          months: 1,
          autoApply: false,
          allowedStartDates: allowOnly('2026-01-20', '2026-02-10'),
          allowedEndDates: allowOnly('2026-01-25'),
          mobilePresentation: 'fullscreen',
        },
        attachTo: document.body,
      })

      try {
        await wrapper.vm.$nextTick()

        expect(monthLabels(wrapper)).toEqual(['January 2026', 'February 2026'])
        expect(pickerLiveText(wrapper)).toBe('January 2026')

        await wrapper.find('[data-date="2026-01-20"]').trigger('click')
        await wrapper.vm.$nextTick()

        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(monthLabels(wrapper)).toEqual(['January 2026'])
        expect(pickerLiveText(wrapper)).toBe('January 2026')
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('rebuilds standalone mobile fullscreen months when end-target constraints expand later months', async () => {
    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: [
            new Date('2026-01-19T00:00:00.000Z'),
            new Date('2026-01-30T00:00:00.000Z'),
          ],
          month: 0,
          year: 2026,
          months: 1,
          autoApply: false,
          allowedStartDates: allowOnly('2026-01-19'),
          allowedEndDates: allowOnly('2026-01-23', '2026-02-10'),
          mobilePresentation: 'fullscreen',
        },
        attachTo: document.body,
      })

      try {
        await wrapper.vm.$nextTick()

        expect(monthLabels(wrapper)).toEqual(['January 2026'])
        expect(pickerLiveText(wrapper).endsWith('January 2026')).toBe(true)

        await wrapper.setProps({ selectionTargetField: 'end' })
        await wrapper.vm.$nextTick()
        await wrapper.vm.$nextTick()

        expect(monthLabels(wrapper)).toEqual(['January 2026', 'February 2026'])
        expect(pickerLiveText(wrapper).endsWith('January 2026')).toBe(true)
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('keeps the mobile fullscreen anchor month when selecting a later rendered month', async () => {
    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          range: false,
          month: 0,
          year: 2026,
          months: 2,
          mobilePresentation: 'fullscreen',
        },
        attachTo: document.body,
      })

      try {
        await wrapper.vm.$nextTick()
        const initialLabels = monthLabels(wrapper)

        expect(pickerLiveText(wrapper)).toBe('January 2026')

        await wrapper.find('[data-date="2026-02-10"]').trigger('click')
        await wrapper.vm.$nextTick()

        expect(monthLabels(wrapper)).toEqual(initialLabels)
        expect(pickerLiveText(wrapper).endsWith('January 2026')).toBe(true)
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('keeps a later visible start month rendered while pruning invalid months after it', async () => {
    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          month: 0,
          year: 2026,
          months: 1,
          autoApply: false,
          allowedStartDates: allowOnly('2026-01-20', '2026-02-10'),
          allowedEndDates: allowOnly('2026-01-25'),
          mobilePresentation: 'fullscreen',
        },
        attachTo: document.body,
      })

      try {
        await wrapper.vm.$nextTick()

        expect(monthLabels(wrapper)).toEqual(['January 2026', 'February 2026'])
        expect(pickerLiveText(wrapper)).toBe('January 2026')

        await wrapper.find('[data-date="2026-02-10"]').trigger('click')
        await wrapper.vm.$nextTick()

        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(monthLabels(wrapper)).toEqual(['January 2026', 'February 2026'])
        expect(pickerLiveText(wrapper)).toBe('January 2026')
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('realigns standalone mobile fullscreen months when a preset selects an off-screen range', async () => {
    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          month: 0,
          year: 2026,
          months: 2,
          mobilePresentation: 'fullscreen',
          presets: [
            {
              label: 'October Window',
              value: () => [new Date('2026-10-10'), new Date('2026-10-15')],
            },
          ],
        },
        attachTo: document.body,
      })

      try {
        expect(monthLabels(wrapper)).toContain('January 2026')
        expect(pickerLiveText(wrapper)).toBe('January 2026')

        await wrapper.find('.v-advanced-date-picker__preset').trigger('click')
        await wrapper.vm.$nextTick()
        await wrapper.vm.$nextTick()

        const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
          wrapper,
          'update:modelValue',
        )

        expect(monthLabels(wrapper)).toContain('October 2026')
        expect(monthLabels(wrapper)).not.toContain('January 2026')
        expect(pickerLiveText(wrapper).endsWith('October 2026')).toBe(true)
        expect(toLocalYmd(finalValue?.[0])).toBe('2026-10-10')
        expect(toLocalYmd(finalValue?.[1])).toBe('2026-10-15')
        expect(wrapper.emitted('presetSelect')).toHaveLength(1)
        expect(wrapper.emitted('update:month')).toBeUndefined()
        expect(wrapper.emitted('update:year')).toBeUndefined()
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('skips unavailable months in standalone mobile inline rendering', async () => {
    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          range: false,
          month: 1,
          year: 2026,
          months: 1,
          allowedDates: allowOnly('2026-02-10', '2026-04-10'),
          mobilePresentation: 'inline',
        },
        attachTo: document.body,
      })

      try {
        await wrapper.vm.$nextTick()

        expect(monthLabels(wrapper)).toEqual(['February 2026', 'April 2026'])
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('rebuilds standalone mobile inline months after a draft range selection narrows later options', async () => {
    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          month: 0,
          year: 2026,
          months: 1,
          autoApply: false,
          allowedStartDates: allowOnly('2026-01-20', '2026-02-10'),
          allowedEndDates: allowOnly('2026-01-25'),
          mobilePresentation: 'inline',
        },
        attachTo: document.body,
      })

      try {
        await wrapper.vm.$nextTick()

        expect(monthLabels(wrapper)).toEqual(['January 2026', 'February 2026'])
        expect(pickerLiveText(wrapper)).toBe('January 2026')

        await wrapper.find('[data-date="2026-01-20"]').trigger('click')
        await wrapper.vm.$nextTick()

        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(monthLabels(wrapper)).toEqual(['January 2026'])
        expect(pickerLiveText(wrapper)).toBe('January 2026')
      } finally {
        wrapper.unmount()
      }
    })
  })

  it('emits a completed range after two valid clicks', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
    })

    const buttons = wrapper.findAll('button[data-date]:not([disabled])')

    await buttons[0].trigger('click')
    await buttons[5].trigger('click')

    const emissions = wrapper.emitted('update:modelValue') ?? []
    const finalValue = emissions.at(-1)?.[0] as [Date | null, Date | null]

    expect(Array.isArray(finalValue)).toBe(true)
    expect(finalValue[0]).toBeInstanceOf(Date)
    expect(finalValue[1]).toBeInstanceOf(Date)
  })

  it('uses allowedStartDates before a range start is chosen', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        allowedStartDates: allowOnly('2026-01-05'),
      },
    })

    expect(
      wrapper.find('[data-date="2026-01-04"]').attributes('disabled'),
    ).toBeDefined()
    expect(
      wrapper.find('[data-date="2026-01-05"]').attributes('disabled'),
    ).toBeUndefined()
  })

  it('uses allowedEndDates while completing a range', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        allowedStartDates: allowOnly('2026-01-05'),
        allowedEndDates: allowOnly('2026-01-09'),
      },
    })

    await wrapper.find('[data-date="2026-01-05"]').trigger('click')
    await wrapper.vm.$nextTick()

    expect(
      wrapper.find('[data-date="2026-01-08"]').attributes('disabled'),
    ).toBeDefined()
    expect(
      wrapper.find('[data-date="2026-01-09"]').attributes('disabled'),
    ).toBeUndefined()
  })

  it('uses end constraints when a complete range targets end selection', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: [
          new Date('2026-01-19T00:00:00.000Z'),
          new Date('2026-01-30T00:00:00.000Z'),
        ],
        month: 0,
        year: 2026,
        selectionTargetField: 'end',
        allowedStartDates: allowOnly('2026-01-19'),
        allowedEndDates: allowOnly('2026-01-23', '2026-01-30'),
      },
    })

    expect(
      wrapper.find('[data-date="2026-01-23"]').attributes('disabled'),
    ).toBeUndefined()

    await wrapper.find('[data-date="2026-01-23"]').trigger('click')
    await wrapper.vm.$nextTick()

    const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
      wrapper,
      'update:modelValue',
    )

    expect(toLocalYmd(finalValue?.[0])).toBe('2026-01-19')
    expect(toLocalYmd(finalValue?.[1])).toBe('2026-01-23')
  })

  it('keeps constrained selected range endpoints visually active while disabled', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        allowedStartDates: allowOnly('2026-01-05'),
        allowedEndDates: allowOnly('2026-01-09'),
      },
    })

    await wrapper.find('[data-date="2026-01-05"]').trigger('click')
    await wrapper.vm.$nextTick()

    const startButton = wrapper.get('[data-date="2026-01-05"]')
    const blockedEndButton = wrapper.get('[data-date="2026-01-08"]')

    expect(startButton.attributes('disabled')).toBeDefined()
    expect(startButton.classes()).toContain(
      'v-advanced-date-picker__day--selected',
    )
    expect(startButton.classes()).toContain(
      'v-advanced-date-picker__day--selected-disabled',
    )
    expect(blockedEndButton.attributes('disabled')).toBeDefined()
    expect(blockedEndButton.classes()).not.toContain(
      'v-advanced-date-picker__day--selected-disabled',
    )

    await wrapper.find('[data-date="2026-01-09"]').trigger('click')
    await wrapper.vm.$nextTick()

    const endButton = wrapper.get('[data-date="2026-01-09"]')

    expect(endButton.attributes('disabled')).toBeDefined()
    expect(endButton.classes()).toContain(
      'v-advanced-date-picker__day--selected',
    )
    expect(endButton.classes()).toContain(
      'v-advanced-date-picker__day--selected-disabled',
    )
  })

  it('validates the second click against the ordered range endpoints', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        allowedStartDates: allowOnly('2026-01-05', '2026-01-10'),
        allowedEndDates: allowOnly('2026-01-10'),
      },
    })

    await wrapper.find('[data-date="2026-01-10"]').trigger('click')
    await wrapper.vm.$nextTick()

    expect(
      wrapper.find('[data-date="2026-01-05"]').attributes('disabled'),
    ).toBeUndefined()
    expect(
      wrapper.find('[data-date="2026-01-06"]').attributes('disabled'),
    ).toBeDefined()

    await wrapper.find('[data-date="2026-01-05"]').trigger('click')

    const emissions = wrapper.emitted('update:modelValue') ?? []
    const finalValue = emissions.at(-1)?.[0] as [Date | null, Date | null]

    expect(toLocalYmd(finalValue[0])).toBe('2026-01-05')
    expect(toLocalYmd(finalValue[1])).toBe('2026-01-10')
  })

  it('emits presetSelect when a preset is clicked', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        presets: [
          {
            label: 'Launch Window',
            value: () => [new Date('2026-01-10'), new Date('2026-01-15')],
          },
        ],
      },
    })

    await wrapper.find('.v-advanced-date-picker__preset').trigger('click')

    expect(wrapper.emitted('presetSelect')).toHaveLength(1)
  })

  it('applies built-in rolling presets through yesterday', async () => {
    let wrapper: ReturnType<typeof render> | undefined

    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-02-14T12:00:00'))

    try {
      wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          month: 1,
          year: 2026,
        },
      })

      const preset = wrapper
        .findAll('.v-advanced-date-picker__preset')
        .find((node) => node.text().trim() === 'Last 30 Days')

      expect(preset).toBeDefined()

      await preset!.trigger('click')
      await wrapper.vm.$nextTick()

      const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
        wrapper,
        'update:modelValue',
      )

      expect(toLocalYmd(finalValue?.[0])).toBe('2026-01-15')
      expect(toLocalYmd(finalValue?.[1])).toBe('2026-02-13')
    } finally {
      wrapper?.unmount()
      vi.useRealTimers()
    }
  })

  it('realigns the desktop viewport when a preset selects a later off-screen range', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        months: 2,
        presets: [
          {
            label: 'March Window',
            value: () => [new Date('2026-03-10'), new Date('2026-03-15')],
          },
        ],
      },
    })

    expect(monthLabels(wrapper)).toEqual(['January 2026', 'February 2026'])

    await wrapper.find('.v-advanced-date-picker__preset').trigger('click')
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    const finalValue = lastEmitted<readonly [Date | null, Date | null]>(
      wrapper,
      'update:modelValue',
    )

    expect(monthLabels(wrapper).slice(-2)).toEqual(['March 2026', 'April 2026'])
    expect(pickerLiveText(wrapper).endsWith('March 2026, April 2026')).toBe(
      true,
    )
    expect(toLocalYmd(finalValue?.[0])).toBe('2026-03-10')
    expect(toLocalYmd(finalValue?.[1])).toBe('2026-03-15')
    expect(wrapper.emitted('presetSelect')).toHaveLength(1)
    expect(wrapper.emitted('update:month')).toBeUndefined()
    expect(wrapper.emitted('update:year')).toBeUndefined()
  })

  for (const propName of ['readonly', 'disabled'] as const) {
    it(`prevents date selection when ${propName} is enabled`, async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          month: 0,
          year: 2026,
          [propName]: true,
        },
        attachTo: document.body,
      })

      const day = wrapper.find('[data-date="2026-01-02"]')

      expect(day.attributes('disabled')).toBeDefined()

      await day.trigger('keydown', { key: 'Enter' })

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()

      wrapper.unmount()
    })
  }

  it('fades days when disabled but keeps a readonly range legible', () => {
    const faded = (state: Record<string, boolean>) => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: [new Date(2026, 0, 5), new Date(2026, 0, 8)],
          max: new Date(2026, 0, 20),
          ...state,
        },
      })
      const result = ['2026-01-06', '2026-01-25'].map((date) =>
        wrapper
          .get(`[data-date="${date}"]`)
          .classes('v-advanced-date-picker__day--disabled'),
      )
      wrapper.unmount()
      return result
    }

    expect(faded({ readonly: true })).toEqual([false, true])
    expect(faded({ disabled: true })).toEqual([true, true])
  })

  it('disables presets that violate start or end constraints', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        presets: [
          {
            label: 'Blocked',
            value: () => [new Date('2026-01-08'), new Date('2026-01-10')],
          },
        ],
        allowedStartDates: allowOnly('2026-01-09'),
        allowedEndDates: allowOnly('2026-01-10'),
      },
    })

    expect(
      wrapper.find('.v-advanced-date-picker__preset').attributes('disabled'),
    ).toBeDefined()

    await wrapper.find('.v-advanced-date-picker__preset').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('presetSelect')).toBeUndefined()
  })

  it.each([
    { width: 1440, tag: 'DIV', row: false },
    { width: 390, tag: 'BUTTON', row: true },
  ])(
    'renders presets for a $width px wide screen',
    async ({ width, tag, row }) => {
      await runWithWindowWidth(async () => {
        const wrapper = render(VAdvancedDatePicker, {
          props: {
            modelValue: [new Date(2026, 0, 5), new Date(2026, 0, 9)],
            presets: [
              {
                label: 'Active',
                value: [new Date(2026, 0, 5), new Date(2026, 0, 9)],
              },
              {
                label: 'Other',
                value: [new Date(2026, 0, 12), new Date(2026, 0, 16)],
              },
            ],
          },
        })
        const presets = wrapper.findAll('.v-advanced-date-picker__preset')

        expect(presets.map((preset) => preset.element.tagName)).toEqual([
          tag,
          tag,
        ])
        expect(wrapper.find('.v-slide-group').exists()).toBe(row)
        if (row) {
          expect(
            presets.map((preset) => preset.attributes('aria-pressed')),
          ).toEqual(['true', 'false'])
        }

        await presets[1].trigger('click')

        expect(wrapper.emitted('presetSelect')).toHaveLength(1)
        wrapper.unmount()
      }, width)
    },
  )

  it('starts on the displayed month instead of the one rendered above it on mobile', async () => {
    await runWithWindowWidth(async () => {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          month: 2,
          year: 2026,
          mobilePresentation: 'fullscreen',
        },
        attachTo: document.body,
      })

      try {
        expect(monthLabels(wrapper)[0]).toBe('February 2026')
        expect(wrapper.findAll('button[tabindex="0"][data-date]')).toHaveLength(
          1,
        )
        expect(
          wrapper
            .get('button[tabindex="0"][data-date]')
            .attributes('data-date'),
        ).toBe('2026-03-01')
      } finally {
        wrapper.unmount()
      }
    })
  })

  it.each([
    { title: 'Travel dates', showPresets: true, dividers: 1 },
    { title: 'Travel dates', showPresets: false, dividers: 0 },
    { title: undefined, showPresets: true, dividers: 0 },
  ])(
    'separates the title $title from the body with presets $showPresets',
    async ({ dividers, ...props }) => {
      await runWithWindowWidth(() => {
        const wrapper = render(VAdvancedDatePicker, {
          props: { modelValue: null, ...props },
        })

        expect(
          wrapper.findAll('.v-advanced-date-picker > .v-divider'),
        ).toHaveLength(dividers)
        wrapper.unmount()
      }, 1440)
    },
  )

  it('hides adjacent month days from the visible grids', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
    })

    const months = wrapper.findAll('.v-advanced-date-picker__month')
    const january = months[0]

    expect(january.find('[data-date="2025-12-31"]').exists()).toBe(false)
    expect(january.find('[data-date="2026-02-01"]').exists()).toBe(false)
    expect(january.findAll('button[data-date]').length).toBe(31)
    expect(
      january.findAll('.v-advanced-date-picker__day-placeholder').length,
    ).toBeGreaterThan(0)
  })

  it('renders only the week rows each month needs', () => {
    const cases = [
      { month: 1, year: 2026, rows: 4 },
      { month: 0, year: 2026, rows: 5 },
      { month: 7, year: 2026, rows: 6 },
    ]

    for (const testCase of cases) {
      const wrapper = render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          months: 1,
          month: testCase.month,
          year: testCase.year,
        },
      })

      expect(wrapper.findAll('.v-advanced-date-picker__week').length).toBe(
        testCase.rows,
      )

      wrapper.unmount()
    }
  })

  it('applies firstDayOfWeek to the weekday order and grid alignment', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        months: 1,
        month: 0,
        year: 2026,
        firstDayOfWeek: 1,
      },
    })

    const weekdays = wrapper
      .findAll('.v-advanced-date-picker__weekday')
      .map((node) => node.text())
    const firstWeek = wrapper.findAll('.v-advanced-date-picker__week')[0]
    const firstWeekCells = firstWeek.findAll(
      '.v-advanced-date-picker__day-cell',
    )

    expect(weekdays[0]).toBe('M')
    expect(firstWeekCells[3].find('[data-date="2026-01-01"]').exists()).toBe(
      true,
    )
  })

  it('renders fixed navigation buttons outside the animated month labels', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
    })

    const labels = wrapper.findAll('.v-advanced-date-picker__month-label')
    const months = wrapper.find('.v-advanced-date-picker__months')
    const viewport = wrapper.find('.v-advanced-date-picker__months-viewport')

    expect(wrapper.find('.v-advanced-date-picker__header').exists()).toBe(false)
    expect(viewport.exists()).toBe(true)
    expect(months.find('.v-advanced-date-picker__nav--prev').exists()).toBe(
      true,
    )
    expect(months.find('.v-advanced-date-picker__nav--next').exists()).toBe(
      true,
    )
    expect(viewport.find('.v-advanced-date-picker__nav--prev').exists()).toBe(
      false,
    )
    expect(viewport.find('.v-advanced-date-picker__nav--next').exists()).toBe(
      false,
    )
    expect(labels[0].find('.v-advanced-date-picker__nav--prev').exists()).toBe(
      false,
    )
    expect(
      labels.at(-1)?.find('.v-advanced-date-picker__nav--next').exists(),
    ).toBe(false)
  })

  it('exposes the rendered month count to the desktop slide animation', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        months: 3,
        year: 2026,
      },
    })

    expect(
      wrapper.find('.v-advanced-date-picker__months').attributes('style'),
    ).toContain('--v-advanced-date-visible-month-count: 3;')
  })

  it.each([
    { direction: 'LTR', rtl: false, button: 'Next month', reverse: false },
    { direction: 'LTR', rtl: false, button: 'Previous month', reverse: true },
    { direction: 'RTL', rtl: true, button: 'Next month', reverse: true },
    { direction: 'RTL', rtl: true, button: 'Previous month', reverse: false },
  ])(
    'slides towards the months it shows for $button in $direction',
    async ({ rtl, button, reverse }) => {
      const wrapper = render(VAdvancedDatePicker, {
        props: { modelValue: null, month: 0, year: 2026 },
        attachTo: document.body,
        vuetify: { locale: { rtl: { en: rtl } } },
      })

      await wrapper.find(`button[aria-label="${button}"]`).trigger('click')

      const slide = 'v-advanced-date-picker__calendar-slide'
      expect(
        wrapper
          .find(`.${slide}${reverse ? '-reverse' : ''}-enter-active`)
          .exists(),
      ).toBe(true)
      wrapper.unmount()
    },
  )

  describe('in cells narrower than a day', () => {
    const observed = new Map<Element, () => void>()
    const track = '.v-advanced-date-picker__months-track'
    const innerWidth = window.innerWidth
    let cellWidth = 39

    beforeEach(() => {
      cellWidth = 39
      observed.clear()
      vi.stubGlobal(
        'ResizeObserver',
        class {
          elements: Element[] = []
          constructor(private callback: () => void) {}
          observe(element: Element) {
            // Vuetify components observe other elements.
            if (!element.closest('.v-advanced-date-picker__months')) return
            this.elements.push(element)
            observed.set(element, this.callback)
          }
          unobserve() {}
          disconnect() {
            this.elements.forEach((element) => observed.delete(element))
          }
        },
      )
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(
        function (this: HTMLElement) {
          // A removed element has no size.
          if (!this.isConnected) return 0
          if (this.matches('.v-advanced-date-picker__day-probe')) return 44
          // Apps may hide other parts, such as the weekdays.
          return this.matches('.v-advanced-date-picker__day-cell')
            ? cellWidth
            : 0
        },
      )
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(
        function (this: HTMLElement) {
          return this.isConnected ? 44 : 0
        },
      )
    })

    afterEach(() => {
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
      window.innerWidth = innerWidth
      window.dispatchEvent(new Event('resize'))
    })

    function renderPicker(props = {}) {
      return render(VAdvancedDatePicker, {
        props: { modelValue: null, month: 0, year: 2026, ...props },
        attachTo: document.body,
      })
    }

    async function settle(wrapper: VueWrapper<any>) {
      await vi.waitFor(() => expect(wrapper.findAll(track)).toHaveLength(1))
      observed.forEach((callback) => callback())
      await wrapper.vm.$nextTick()
    }

    const expectNarrow = (wrapper: VueWrapper<any>, expected: boolean) =>
      wrapper
        .findAll('.v-advanced-date-picker__day')
        .forEach((day) =>
          expect(!!day.element.closest('[class*="--narrow"]')).toBe(expected),
        )

    it('lets days follow the cell width, also after the picker changes its month', async () => {
      const wrapper = renderPicker()
      await settle(wrapper)
      expectNarrow(wrapper, true)

      // These render the slot of the card, not the picker.
      for (const button of ['Next month', 'Previous month']) {
        await wrapper.find(`button[aria-label="${button}"]`).trigger('click')
        await settle(wrapper)
        expectNarrow(wrapper, true)
      }

      // Replaces the observed cell.
      await wrapper.setProps({ firstDayOfWeek: 3 })
      await settle(wrapper)
      expectNarrow(wrapper, true)

      cellWidth = 44
      await settle(wrapper)
      expectNarrow(wrapper, false)

      wrapper.unmount()
      expect(observed.size).toBe(0)
    })

    it('keeps following it from a mobile list to a desktop slide', async () => {
      window.innerWidth = 700
      const wrapper = renderPicker({ mobilePresentation: 'inline' })
      await settle(wrapper)
      expect(
        wrapper.find('.v-advanced-date-picker__months--mobile-scroll').exists(),
      ).toBe(true)

      window.innerWidth = 1400
      window.dispatchEvent(new Event('resize'))
      await wrapper.vm.$nextTick()
      await settle(wrapper)
      expect(
        wrapper.find('.v-advanced-date-picker__months-viewport').exists(),
      ).toBe(true)
      expectNarrow(wrapper, true)

      await wrapper.find('button[aria-label="Next month"]').trigger('click')
      expect(
        wrapper.find('.v-advanced-date-picker__months--step').exists(),
      ).toBe(true)
      wrapper.unmount()
    })
  })

  describe('slide distance', () => {
    const step = '.v-advanced-date-picker__months--step'
    const click = (selector: string) => (wrapper: VueWrapper<any>) =>
      wrapper.find(selector).trigger('click')
    const press =
      (key: string, shiftKey = false) =>
      (wrapper: VueWrapper<any>) =>
        wrapper
          .findAll('button[data-date][tabindex="0"]')
          // The leaving months come first.
          .at(-1)!
          .trigger('keydown', { key, shiftKey })
    const next = click('button[aria-label="Next month"]')

    function renderPicker(props = {}) {
      return render(VAdvancedDatePicker, {
        props: {
          modelValue: null,
          month: 0,
          year: 2026,
          presets: [
            {
              label: 'Next year',
              value: [new Date(2027, 0, 1), new Date(2027, 0, 2)],
            },
          ],
          ...props,
        },
        attachTo: document.body,
      })
    }

    it.each([
      ['the next button', next, true],
      [
        'the previous button',
        click('button[aria-label="Previous month"]'),
        true,
      ],
      ['a preset', click('.v-advanced-date-picker__preset'), false],
      ['Shift+PageDown', press('PageDown', true), false],
      ['Shift+PageUp', press('PageUp', true), false],
      [
        'a new model value',
        (wrapper: VueWrapper<any>) =>
          wrapper.setProps({
            modelValue: [new Date(2026, 5, 1), new Date(2026, 5, 2)],
          }),
        false,
      ],
    ])('fits the move by %s', async (_name, navigate, isStep) => {
      const wrapper = renderPicker()
      // A class left over from a step must not survive a jump.
      await next(wrapper)
      expect(wrapper.find(step).exists()).toBe(true)
      await vi.waitFor(() =>
        expect(
          wrapper.findAll('.v-advanced-date-picker__months-track'),
        ).toHaveLength(1),
      )

      const before = wrapper.find('.v-advanced-date-picker__months').text()
      await navigate(wrapper)
      await wrapper.vm.$nextTick()

      expect(wrapper.find('.v-advanced-date-picker__months').text()).not.toBe(
        before,
      )
      expect(wrapper.find(step).exists()).toBe(isStep)
      wrapper.unmount()
    })

    it('is the whole track while another slide still runs', async () => {
      const wrapper = renderPicker()

      await next(wrapper)
      expect(wrapper.find(step).exists()).toBe(true)
      await next(wrapper)

      expect(wrapper.find(step).exists()).toBe(false)
      wrapper.unmount()
    })

    it('is one month where the next month skips a gap', async () => {
      const wrapper = renderPicker({
        // No selectable day in March and April.
        allowedDates: (date: unknown) =>
          ![2, 3].includes((date as Date).getMonth()),
      })

      await next(wrapper)

      expect(wrapper.text()).toContain('May 2026')
      expect(wrapper.find(step).exists()).toBe(true)
      wrapper.unmount()
    })

    it('is the whole track where the months wrap', async () => {
      const offsetTop = vi
        .spyOn(HTMLElement.prototype, 'offsetTop', 'get')
        .mockImplementation(function (this: HTMLElement) {
          return this.previousElementSibling ? 300 : 0
        })
      const wrapper = renderPicker()

      await next(wrapper)

      expect(wrapper.text()).toContain('March 2026')
      expect(wrapper.find(step).exists()).toBe(false)
      wrapper.unmount()
      offsetTop.mockRestore()
    })
  })

  it('does not reuse the clicked previous button as the next button after navigation', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    const previousButton = wrapper.find('button[aria-label="Previous month"]')
    const previousElement = previousButton.element

    await previousButton.trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('December 2025')
    expect(wrapper.text()).toContain('January 2026')

    const nextButton = wrapper.find('button[aria-label="Next month"]')

    expect(nextButton.element).not.toBe(previousElement)

    wrapper.unmount()
  })

  it('emits month updates when navigating with the controls', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
    })

    await wrapper.find('button[aria-label="Next month"]').trigger('click')

    expect(wrapper.emitted('update:month')).toEqual([[1]])
    expect(wrapper.emitted('update:year')).toBeUndefined()
  })

  it('keeps the desktop multi-month viewport anchored when selecting a later visible month', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        range: false,
        month: 0,
        year: 2026,
        months: 2,
      },
    })

    await wrapper.find('[data-date="2026-02-10"]').trigger('click')

    expect(monthLabels(wrapper)).toEqual(['January 2026', 'February 2026'])
    expect(wrapper.emitted('update:month')).toBeUndefined()
    expect(wrapper.emitted('update:year')).toBeUndefined()
  })

  it('keeps the current end month visible while targeting end-date replacement', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: [
          new Date('2026-01-12T00:00:00.000Z'),
          new Date('2026-03-19T00:00:00.000Z'),
        ],
        month: 0,
        year: 2026,
        months: 2,
        selectionTargetField: 'start',
      },
      attachTo: document.body,
    })

    expect(monthLabels(wrapper)).toEqual(['January 2026', 'February 2026'])

    await wrapper.setProps({ selectionTargetField: 'end' })

    expect(monthLabels(wrapper).slice(-2)).toEqual([
      'February 2026',
      'March 2026',
    ])

    await wrapper.vm.focusActiveDate()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(monthLabels(wrapper).slice(-2)).toEqual([
      'February 2026',
      'March 2026',
    ])

    await wrapper.setProps({ selectionTargetField: 'start' })

    expect(monthLabels(wrapper).slice(-2)).toEqual([
      'January 2026',
      'February 2026',
    ])
    expect(wrapper.emitted('update:month')).toBeUndefined()
    expect(wrapper.emitted('update:year')).toBeUndefined()

    wrapper.unmount()
  })

  it('disables both month buttons when a multi-month viewport cannot reveal another allowed month', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        months: 2,
        min: new Date('2026-01-10'),
        max: new Date('2026-02-10'),
      },
    })

    const previousButton = wrapper.find('button[aria-label="Previous month"]')
    const nextButton = wrapper.find('button[aria-label="Next month"]')

    expect(previousButton.attributes('disabled')).toBeDefined()
    expect(nextButton.attributes('disabled')).toBeDefined()

    await previousButton.trigger('click')
    await nextButton.trigger('click')

    expect(wrapper.emitted('update:month')).toBeUndefined()
    expect(wrapper.emitted('update:year')).toBeUndefined()
  })

  it('disables next navigation when no selectable dates remain before max', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 1,
        year: 2026,
        months: 1,
        allowedDates: allowOnly('2026-01-15', '2026-02-05'),
        max: new Date(2026, 3, 30),
      },
    })

    expect(
      wrapper
        .find('button[aria-label="Previous month"]')
        .attributes('disabled'),
    ).toBeUndefined()
    expect(
      wrapper.find('button[aria-label="Next month"]').attributes('disabled'),
    ).toBeDefined()
  })

  it('recomputes navigation availability from the draft range when autoApply is false', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        months: 1,
        autoApply: false,
        max: new Date(2026, 1, 28),
        allowedStartDates: allowOnly('2026-01-20', '2026-02-10'),
        allowedEndDates: allowOnly('2026-01-25'),
      },
    })

    expect(
      wrapper.find('button[aria-label="Next month"]').attributes('disabled'),
    ).toBeUndefined()

    await wrapper.find('[data-date="2026-01-20"]').trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(
      wrapper.find('button[aria-label="Next month"]').attributes('disabled'),
    ).toBeDefined()
  })

  it('skips a fully unavailable adjacent month when a later month is selectable', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 1,
        year: 2026,
        months: 1,
        allowedDates: allowOnly('2026-02-10', '2026-04-10'),
      },
    })

    expect(
      wrapper.find('button[aria-label="Next month"]').attributes('disabled'),
    ).toBeUndefined()
    await wrapper.get('button[aria-label="Next month"]').trigger('click')
    expect(monthLabels(wrapper).at(-1)).toBe('April 2026')
    expect(
      wrapper.get('[data-date="2026-04-10"]').attributes('disabled'),
    ).toBeUndefined()
  })

  it('renders built-in picker strings from the active locale', () => {
    const wrapper = render(VAdvancedDatePicker, {
      locale: 'lt',
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        autoApply: false,
        showWeekNumbers: true,
      },
    })

    expect(wrapper.text()).toContain('Taikyti')
    expect(wrapper.text()).toContain('Atšaukti')
    expect(wrapper.text()).toContain('Šiandien')
    expect(wrapper.text()).toContain('Sav.')
    expect(wrapper.find('button[aria-label="Ankstesnis mėnuo"]').exists()).toBe(
      true,
    )
    expect(wrapper.find('button[aria-label="Kitas mėnuo"]').exists()).toBe(true)
  })

  it('updates picker strings when the active locale changes at runtime', async () => {
    const { wrapper, vuetify } = renderWithVuetify(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        autoApply: false,
        showWeekNumbers: true,
      },
    })

    expect(wrapper.text()).toContain('Apply')
    expect(wrapper.text()).toContain('Today')

    ;(vuetify as any).locale.current.value = 'lt'
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Taikyti')
    expect(wrapper.text()).toContain('Atšaukti')
    expect(wrapper.text()).toContain('Šiandien')
    expect(wrapper.text()).toContain('Sav.')
    expect(wrapper.find('button[aria-label="Ankstesnis mėnuo"]').exists()).toBe(
      true,
    )
    expect(wrapper.find('button[aria-label="Kitas mėnuo"]').exists()).toBe(true)

    wrapper.unmount()
  })

  it('preserves partial consumer locale overrides while filling defaults', () => {
    const wrapper = render(VAdvancedDatePicker, {
      vuetify: {
        locale: {
          messages: {
            en: {
              dateInputAdvanced: {
                actions: {
                  apply: 'Confirm dates',
                },
              },
            },
          },
        },
      } as any,
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        autoApply: false,
      },
    })

    expect(wrapper.text()).toContain('Confirm dates')
    expect(wrapper.text()).toContain('Cancel')
    expect(wrapper.text()).toContain('Today')

    wrapper.unmount()
  })

  it('does not echo synced month props back to the parent', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
    })

    await wrapper.setProps({ month: 2 })

    expect(wrapper.emitted('update:month')).toBeUndefined()
    expect(wrapper.emitted('update:year')).toBeUndefined()
  })

  it('does not emit month updates when only the visible month count changes', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        months: 2,
      },
    })

    await wrapper.setProps({ months: 3 })

    expect(wrapper.emitted('update:month')).toBeUndefined()
    expect(wrapper.emitted('update:year')).toBeUndefined()
  })

  it('realigns the rendered months when the parent updates modelValue after mount', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        range: false,
        month: 0,
        year: 2026,
      },
    })

    expect(pickerLiveText(wrapper)).toBe('January 2026, February 2026')

    await wrapper.setProps({
      modelValue: new Date('2026-03-05'),
    })

    expect(pickerLiveText(wrapper).endsWith('March 2026, April 2026')).toBe(
      true,
    )
    expect(wrapper.emitted('update:month')).toBeUndefined()
    expect(wrapper.emitted('update:year')).toBeUndefined()
  })

  it('moves focus with arrow keys and selects with enter', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    const first = wrapper.find('[data-date="2026-01-01"]')

    await first.trigger('focus')
    await first.trigger('keydown', { key: 'ArrowRight' })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(
      (document.activeElement as HTMLElement | null)?.getAttribute('data-date'),
    ).toBe('2026-01-02')

    await wrapper
      .find('[data-date="2026-01-02"]')
      .trigger('keydown', { key: 'Enter' })

    const emissions = wrapper.emitted('update:modelValue') ?? []
    const finalValue = emissions.at(-1)?.[0] as [Date | null, Date | null]

    expect(toLocalYmd(finalValue[0])).toBe('2026-01-02')
    expect(finalValue[1]).toBeNull()

    wrapper.unmount()
  })

  it('aligns Home and End keyboard navigation with firstDayOfWeek', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        months: 1,
        month: 0,
        year: 2026,
        firstDayOfWeek: 1,
      },
      attachTo: document.body,
    })

    const first = wrapper.find('[data-date="2026-01-01"]')

    await first.trigger('focus')
    await first.trigger('keydown', { key: 'End' })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(
      (document.activeElement as HTMLElement | null)?.getAttribute('data-date'),
    ).toBe('2026-01-04')

    await wrapper
      .find('[data-date="2026-01-04"]')
      .trigger('keydown', { key: 'Home' })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(
      (document.activeElement as HTMLElement | null)?.getAttribute('data-date'),
    ).toBe('2025-12-29')

    wrapper.unmount()
  })

  it('focuses a date after navigating to a different month view', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    await wrapper.vm.focusDate(new Date('2026-03-05'))
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(
      (document.activeElement as HTMLElement | null)?.getAttribute('data-date'),
    ).toBe('2026-03-05')
    expect(wrapper.text()).toContain('March 2026')
    expect(wrapper.text()).toContain('April 2026')

    wrapper.unmount()
  })

  it('falls back from a disabled focus target in the active direction', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        range: false,
        month: 0,
        year: 2026,
        allowedDates: (date: unknown) =>
          !(date instanceof Date) || toLocalYmd(date) !== '2026-01-15',
      },
      attachTo: document.body,
    })

    await wrapper.find('[data-date="2026-01-10"]').trigger('focus')
    await wrapper.vm.focusDate(new Date('2026-01-15'))
    await wrapper.vm.$nextTick()

    expect(
      (document.activeElement as HTMLElement | null)?.getAttribute('data-date'),
    ).toBe('2026-01-16')

    await wrapper.find('[data-date="2026-01-20"]').trigger('focus')
    await wrapper.vm.focusDate(new Date('2026-01-15'))
    await wrapper.vm.$nextTick()

    expect(
      (document.activeElement as HTMLElement | null)?.getAttribute('data-date'),
    ).toBe('2026-01-14')

    wrapper.unmount()
  })

  it('keeps one focusable day across padded multi-month boundaries', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: new Date('2026-01-31'),
        range: false,
        month: 0,
        year: 2026,
        months: 2,
      },
    })

    const activeDays = wrapper.findAll('button[data-date][tabindex="0"]')

    expect(activeDays).toHaveLength(1)
    expect(activeDays[0].attributes('data-date')).toBe('2026-01-31')
    expect(
      wrapper.findAll(
        '.v-advanced-date-picker__day-cell--outside button[data-date]',
      ),
    ).toHaveLength(0)

    wrapper.unmount()
  })

  it('resets the range on the third click', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
    })

    await wrapper.find('[data-date="2026-01-02"]').trigger('click')
    await wrapper.find('[data-date="2026-01-07"]').trigger('click')
    await wrapper.find('[data-date="2026-01-12"]').trigger('click')

    const emissions = wrapper.emitted('update:modelValue') ?? []
    const finalValue = emissions.at(-1)?.[0] as [Date | null, Date | null]

    expect(toLocalYmd(finalValue[0])).toBe('2026-01-12')
    expect(finalValue[1]).toBeNull()
  })

  it('returns to start constraints after a completed range', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        allowedStartDates: allowOnly('2026-01-10', '2026-01-12'),
        allowedEndDates: allowOnly('2026-01-15'),
      },
    })

    await wrapper.find('[data-date="2026-01-10"]').trigger('click')
    await wrapper.find('[data-date="2026-01-15"]').trigger('click')
    await wrapper.vm.$nextTick()

    expect(
      wrapper.find('[data-date="2026-01-11"]').attributes('disabled'),
    ).toBeDefined()

    await wrapper.find('[data-date="2026-01-12"]').trigger('click')

    const emissions = wrapper.emitted('update:modelValue') ?? []
    const finalValue = emissions.at(-1)?.[0] as [Date | null, Date | null]

    expect(toLocalYmd(finalValue[0])).toBe('2026-01-12')
    expect(finalValue[1]).toBeNull()
  })

  it('emits the local calendar days for april ranges', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 3,
        year: 2026,
      },
    })

    await wrapper.find('[data-date="2026-04-01"]').trigger('click')
    await wrapper.find('[data-date="2026-04-10"]').trigger('click')

    const emissions = wrapper.emitted('update:modelValue') ?? []
    const finalValue = emissions.at(-1)?.[0] as [Date | null, Date | null]

    expect(toLocalYmd(finalValue[0])).toBe('2026-04-01')
    expect(toLocalYmd(finalValue[1])).toBe('2026-04-10')
  })

  it('includes the preselected start day in the initial range highlight', () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: [new Date(2026, 0, 2, 12), new Date(2026, 0, 5, 12)],
        months: 1,
        month: 0,
        year: 2026,
      },
    })

    const inRangeDays = wrapper.findAll(
      '.v-advanced-date-picker__day-cell--in-range button[data-date]',
    )

    expect(inRangeDays.map((node) => node.attributes('data-date'))).toEqual([
      '2026-01-02',
      '2026-01-03',
      '2026-01-04',
      '2026-01-05',
    ])
  })

  it('keeps the range preview visible while crossing gaps between weeks', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
    })

    await wrapper.find('[data-date="2026-01-02"]').trigger('click')
    await wrapper.find('[data-date="2026-01-10"]').trigger('mouseenter')

    expect(
      wrapper.findAll('.v-advanced-date-picker__day-cell--preview').length,
    ).toBeGreaterThan(0)

    await wrapper.find('[data-date="2026-01-10"]').trigger('mouseleave')

    expect(
      wrapper.findAll('.v-advanced-date-picker__day-cell--preview').length,
    ).toBeGreaterThan(0)

    await wrapper.find('.v-advanced-date-picker__months').trigger('mouseleave')

    expect(
      wrapper.findAll('.v-advanced-date-picker__day-cell--preview').length,
    ).toBe(0)
  })

  it('suppresses the range preview for invalid hovered completions', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
        allowedStartDates: allowOnly('2026-01-05'),
        allowedEndDates: allowOnly('2026-01-09'),
      },
    })

    await wrapper.find('[data-date="2026-01-05"]').trigger('click')
    await wrapper.find('[data-date="2026-01-08"]').trigger('mouseenter')

    expect(
      wrapper.findAll('.v-advanced-date-picker__day-cell--preview').length,
    ).toBe(0)

    await wrapper.find('[data-date="2026-01-09"]').trigger('mouseenter')

    expect(
      wrapper.findAll('.v-advanced-date-picker__day-cell--preview').length,
    ).toBeGreaterThan(0)
  })

  it('renders the range preview while replacing an existing end date', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: [
          new Date('2026-01-19T00:00:00.000Z'),
          new Date('2026-01-30T00:00:00.000Z'),
        ],
        month: 0,
        year: 2026,
        selectionTargetField: 'end',
        allowedStartDates: allowOnly('2026-01-19'),
        allowedEndDates: allowOnly('2026-01-23', '2026-01-30'),
      },
    })

    await wrapper.find('[data-date="2026-01-23"]').trigger('mouseenter')

    expect(
      wrapper
        .findAll('.v-advanced-date-picker__day-cell--preview button[data-date]')
        .map((node) => node.attributes('data-date')),
    ).toEqual([
      '2026-01-19',
      '2026-01-20',
      '2026-01-21',
      '2026-01-22',
      '2026-01-23',
    ])
  })

  it('shows a Vuetify ripple when pressing a date', async () => {
    const wrapper = render(VAdvancedDatePicker, {
      props: {
        modelValue: null,
        month: 0,
        year: 2026,
      },
      attachTo: document.body,
    })

    const day = wrapper.find('[data-date="2026-01-02"]')

    await day.trigger('mousedown', { clientX: 12, clientY: 12 })

    expect(day.find('.v-ripple__container').exists()).toBe(true)

    wrapper.unmount()
  })
})
