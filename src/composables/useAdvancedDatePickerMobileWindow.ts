import { computed, nextTick, onBeforeUnmount, ref, watch, type Ref } from 'vue'

import type { AdvancedDateAdapter, NormalizedRange } from '@/types'
import { dateKey } from '@/util/dates'
import {
  MONTH_SEARCH_BATCH,
  type MonthAvailability,
} from './useAdvancedDateMonthAvailability'

const MOBILE_INITIAL_PREVIOUS_MONTHS = 1
const MOBILE_INITIAL_NEXT_MONTHS = 5
const MOBILE_LOAD_MONTH_STEP = 3
// A tall list keeps more: see countRemovableMonths.
const MOBILE_MAX_RENDERED_MONTHS = 10

export function useAdvancedDatePickerMobileWindow<TDate>(options: {
  adapter: AdvancedDateAdapter<TDate>
  availability: MonthAvailability<TDate>
  desktopVisibleMonths: Ref<TDate[]>
  displayedMonth: Ref<TDate>
  setDisplayedMonth: (month: TDate) => void
  selectionChangeOrigin: Ref<'external' | 'internal'>
  isMobileScroll: Ref<boolean>
  isMobileFullscreen: Ref<boolean>
  columns: Ref<number>
  months: Ref<number>
  selection: Ref<NormalizedRange<TDate>>
}) {
  const containerRef = ref<HTMLElement | null>(null)
  const monthsTrackRef = ref<HTMLElement | null>(null)
  const mobileWindowStart = ref<TDate | null>(null)
  const mobileWindowCount = ref(0)
  const forwardSpan = ref(MONTH_SEARCH_BATCH)
  const backwardSpan = ref(MONTH_SEARCH_BATCH)
  const mobileInlineHeight = ref<number | null>(null)
  const mobileMutating = ref(false)
  const pendingMobileScrollMonthKey = ref('')
  let scrollFrame = 0
  let touchStartY: number | null = null

  // Side by side, the same number of months is only half as tall.
  const maxRenderedMonths = computed(
    () => MOBILE_MAX_RENDERED_MONTHS * options.columns.value,
  )
  const loadMonthStep = computed(
    () => MOBILE_LOAD_MONTH_STEP * options.columns.value,
  )

  const mobileWindowBaseCount = computed(() =>
    Math.max(
      options.months.value + MOBILE_INITIAL_NEXT_MONTHS * options.columns.value,
      7,
    ),
  )

  const window = computed(() =>
    mobileWindowStart.value
      ? options.availability.collect(
          mobileWindowStart.value,
          mobileWindowCount.value,
          forwardSpan.value,
          [options.displayedMonth.value],
        )
      : { months: [], next: { kind: 'boundary' as const } },
  )
  const mobileVisibleMonths = computed<TDate[]>((previous) => {
    const months = window.value.months
    return previous?.length === months.length &&
      months.every((month, index) =>
        options.adapter.isSameMonth(month, previous[index]),
      )
      ? previous
      : months
  })
  const previous = computed(() =>
    mobileWindowStart.value
      ? options.availability.find(
          mobileWindowStart.value,
          -1,
          backwardSpan.value,
        )
      : { kind: 'boundary' as const },
  )
  const next = computed(() => window.value.next)

  // Paired months fill fixed columns; one whose neighbour is skipped or out of
  // bounds has none. Neighbours that are only not rendered yet still count.
  const loneMonthKeys = computed(() => {
    const keys = new Set<string>()
    if (options.columns.value < 2) return keys

    const { adapter } = options
    const known = [...mobileVisibleMonths.value]
    if (previous.value.kind === 'found') known.unshift(previous.value.month)
    if (next.value.kind === 'found') known.push(next.value.month)

    for (const month of mobileVisibleMonths.value) {
      const neighbour = adapter.addMonths(
        month,
        adapter.getMonth(month) % 2 ? -1 : 1,
      )
      if (!known.some((entry) => adapter.isSameMonth(entry, neighbour)))
        keys.add(dateKey(adapter, month))
    }
    return keys
  })

  function resetWindow(anchor: TDate) {
    const targetMonth = options.adapter.startOfMonth(anchor)
    forwardSpan.value = MONTH_SEARCH_BATCH
    backwardSpan.value = MONTH_SEARCH_BATCH
    let start = targetMonth
    for (
      let index = 0;
      index < MOBILE_INITIAL_PREVIOUS_MONTHS * options.columns.value;
      index++
    ) {
      const result = options.availability.find(start, -1)
      if (result.kind !== 'found') break
      start = result.month
    }
    mobileWindowStart.value = start
    mobileWindowCount.value = Math.min(
      mobileWindowBaseCount.value,
      maxRenderedMonths.value,
    )
    pendingMobileScrollMonthKey.value = dateKey(options.adapter, targetMonth)
  }

  const visibleMonths = computed(() =>
    options.isMobileScroll.value
      ? mobileVisibleMonths.value
      : options.desktopVisibleMonths.value,
  )

  const monthsTrackKey = computed(() =>
    visibleMonths.value
      .map((month) => dateKey(options.adapter, month))
      .join(':'),
  )

  const monthsStyle = computed(() => {
    const style: Record<string, string> = {
      touchAction: 'pan-y',
    }

    if (
      options.isMobileScroll.value &&
      !options.isMobileFullscreen.value &&
      mobileInlineHeight.value
    ) {
      style.blockSize = `${mobileInlineHeight.value}px`
    }

    return style
  })

  function setMonthsTrackRef(element: unknown) {
    if (element instanceof HTMLElement) {
      monthsTrackRef.value = element
      return
    }

    monthsTrackRef.value = null
  }

  function getMonthElements() {
    return Array.from(
      monthsTrackRef.value?.querySelectorAll<HTMLElement>(
        '.v-advanced-date-picker__month',
      ) ?? [],
    )
  }

  function findMonthElement(key: string) {
    return (
      getMonthElements().find((element) => element.dataset.month === key) ??
      null
    )
  }

  function getLeadingVisibleMonthElement() {
    const container = containerRef.value
    if (!container) return null

    return (
      getMonthElements().find(
        (element) =>
          element.offsetTop + element.offsetHeight > container.scrollTop + 1,
      ) ??
      getMonthElements()[0] ??
      null
    )
  }

  function measureMobileInlineHeight() {
    if (!options.isMobileScroll.value || options.isMobileFullscreen.value) {
      mobileInlineHeight.value = null
      return
    }

    // Fit the months the list opens on, not the earlier one rendered above.
    const elements = getMonthElements()
    const anchor = Math.max(
      elements.findIndex(
        (element) =>
          element.dataset.month === pendingMobileScrollMonthKey.value,
      ),
      0,
    )
    const months = elements.slice(anchor, anchor + options.months.value)
    if (!months.length) return

    // Measure calendar offsets, which include gap indicators between months.
    const first = months[0]
    const last = months.at(-1)!
    const padding = containerRef.value
      ? getComputedStyle(containerRef.value)
      : null
    mobileInlineHeight.value =
      last.offsetTop +
      last.offsetHeight -
      first.offsetTop +
      (Number.parseFloat(padding?.paddingTop || '0') || 0) +
      (Number.parseFloat(padding?.paddingBottom || '0') || 0)
  }

  // Closer to an end than this, the list loads more months there.
  function getLoadDistance(container: HTMLElement) {
    return Math.max(container.clientHeight * 0.5, 120)
  }

  // Months beyond the load distance, per side. Only these may make room for
  // loaded ones: dropping more would bring that end close enough to load it
  // again, and the list would never come to rest.
  function countRemovableMonths() {
    const container = containerRef.value
    const elements = getMonthElements()
    if (!container) return { above: 0, below: 0 }

    const distance = getLoadDistance(container)
    const top = container.scrollTop - distance
    const bottom = container.scrollTop + container.clientHeight + distance
    const first = elements.filter((element) => element.offsetTop < top).at(-1)
    const last = elements.find(
      (element) => element.offsetTop + element.offsetHeight > bottom,
    )
    // Months side by side stay together.
    return {
      above: first
        ? elements.filter((element) => element.offsetTop < first.offsetTop)
            .length
        : 0,
      below: last
        ? elements.filter((element) => element.offsetTop > last.offsetTop)
            .length
        : 0,
    }
  }

  // A list higher than the first months could not scroll to the one it opens on.
  async function fillMobileList(month: TDate) {
    const container = containerRef.value
    const target = findMonthElement(dateKey(options.adapter, month))
    const last = getMonthElements().at(-1)
    if (!container || !target || !last?.offsetHeight) return

    const missing =
      target.offsetTop +
      container.clientHeight +
      getLoadDistance(container) -
      (last.offsetTop + last.offsetHeight)
    if (missing <= 0 || next.value.kind !== 'found') return

    mobileMutating.value = true
    mobileWindowCount.value =
      mobileVisibleMonths.value.length +
      Math.ceil(missing / last.offsetHeight) * options.columns.value
    await nextTick()
    mobileMutating.value = false
  }

  function captureMonthScrollReference() {
    const container = containerRef.value
    const month = getLeadingVisibleMonthElement()
    if (!container || !month?.dataset.month) return null

    return {
      key: month.dataset.month,
      offset: month.offsetTop - container.scrollTop,
    }
  }

  function restoreMonthScrollReference(
    reference: { key: string; offset: number } | null,
  ) {
    const container = containerRef.value
    if (!container || !reference) return

    const month = findMonthElement(reference.key)
    if (!month) return

    container.scrollTop = Math.max(month.offsetTop - reference.offset, 0)
  }

  function scrollMonthIntoView(month: TDate) {
    const container = containerRef.value
    const element = findMonthElement(dateKey(options.adapter, month))
    if (!container || !element) return

    // Keep the container's own spacing above the label, but stay inside the gap
    // so the month above does not count as the leading visible one.
    const spacing = Math.min(
      Number.parseFloat(getComputedStyle(container).paddingTop) || 0,
      Number.parseFloat(
        monthsTrackRef.value
          ? getComputedStyle(monthsTrackRef.value).rowGap
          : '0',
      ) || 0,
    )
    container.scrollTop = Math.max(element.offsetTop - spacing, 0)
  }

  function syncDisplayedMonthFromScroll() {
    if (!options.isMobileScroll.value) return

    const leading = getLeadingVisibleMonthElement()
    const key = leading?.dataset.month
    if (!key) return

    // Side by side, the displayed month may be the second one in the top row.
    const displayed = findMonthElement(
      dateKey(
        options.adapter,
        options.adapter.startOfMonth(options.displayedMonth.value),
      ),
    )
    if (options.columns.value > 1 && displayed?.offsetTop === leading.offsetTop)
      return

    const month = visibleMonths.value.find(
      (entry) => dateKey(options.adapter, entry) === key,
    )
    if (month) options.setDisplayedMonth(month)
  }

  async function prependMobileMonths(continueSearch = false) {
    if (
      !options.isMobileScroll.value ||
      mobileMutating.value ||
      !mobileWindowStart.value
    )
      return
    if (continueSearch && previous.value.kind === 'pending')
      backwardSpan.value += MONTH_SEARCH_BATCH
    const added: TDate[] = []
    let first = mobileWindowStart.value
    for (let index = 0; index < loadMonthStep.value; index++) {
      const result = options.availability.find(first, -1, backwardSpan.value)
      if (result.kind !== 'found') break
      added.unshift(result.month)
      first = result.month
    }
    if (!added.length) return
    const reference = captureMonthScrollReference()
    const { below } = countRemovableMonths()
    mobileMutating.value = true
    // Keep the already rendered far edge reachable after prepending across a gap.
    forwardSpan.value = Math.max(forwardSpan.value, backwardSpan.value)
    const count = mobileVisibleMonths.value.length + added.length
    mobileWindowCount.value = Math.max(
      count - below,
      Math.min(count, maxRenderedMonths.value),
    )
    mobileWindowStart.value = first
    await nextTick()
    restoreMonthScrollReference(reference)
    mobileMutating.value = false
  }

  async function appendMobileMonths(continueSearch = false) {
    if (
      !options.isMobileScroll.value ||
      mobileMutating.value ||
      !mobileWindowStart.value
    )
      return
    const reference = captureMonthScrollReference()
    const { above } = countRemovableMonths()
    mobileMutating.value = true
    if (continueSearch && next.value.kind === 'pending')
      forwardSpan.value += MONTH_SEARCH_BATCH
    const expanded = options.availability.collect(
      mobileWindowStart.value,
      mobileVisibleMonths.value.length + loadMonthStep.value,
      forwardSpan.value,
      [options.displayedMonth.value],
    ).months
    const excess = Math.max(expanded.length - maxRenderedMonths.value, 0)
    const retained = expanded.slice(Math.min(excess, above))
    mobileWindowCount.value = retained.length
    mobileWindowStart.value = retained[0]
    await nextTick()
    restoreMonthScrollReference(reference)
    mobileMutating.value = false
  }

  // At the top of a short window there may be no scrollable overflow. Wheel
  // and touch gestures still let users continue searching earlier months.
  function onMonthsWheel(event: WheelEvent) {
    if (event.deltaY < 0 && containerRef.value?.scrollTop === 0) {
      void prependMobileMonths(true)
    }
  }

  function onMonthsTouchStart(event: TouchEvent) {
    touchStartY = event.touches[0]?.clientY ?? null
  }

  function onMonthsTouchEnd(event: TouchEvent) {
    const endY = event.changedTouches[0]?.clientY
    if (
      touchStartY != null &&
      endY != null &&
      endY - touchStartY > 40 &&
      containerRef.value?.scrollTop === 0
    ) {
      void prependMobileMonths(true)
    }
    touchStartY = null
  }

  function onMonthsScroll() {
    if (!options.isMobileScroll.value || scrollFrame) return

    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0

      const container = containerRef.value
      if (!container) return

      syncDisplayedMonthFromScroll()

      const threshold = getLoadDistance(container)
      const distanceToBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight

      if (container.scrollTop <= threshold) {
        void prependMobileMonths(true)
      }

      if (distanceToBottom <= threshold) {
        void appendMobileMonths()
      }
    })
  }

  async function handleMonthsRendered() {
    const previousHeight = mobileInlineHeight.value

    if (pendingMobileScrollMonthKey.value || !previousHeight) {
      measureMobileInlineHeight()
    }

    if (!pendingMobileScrollMonthKey.value) return

    // The measured height is what makes the inline list scrollable.
    if (mobileInlineHeight.value !== previousHeight) await nextTick()

    const month = visibleMonths.value.find(
      (entry) =>
        dateKey(options.adapter, entry) === pendingMobileScrollMonthKey.value,
    )

    if (month) {
      await fillMobileList(month)
      scrollMonthIntoView(month)
    }
    pendingMobileScrollMonthKey.value = ''
  }

  watch(
    [options.isMobileScroll, options.displayedMonth],
    ([mobile, displayedMonth]) => {
      if (!mobile) {
        mobileWindowStart.value = null
        mobileWindowCount.value = 0
        mobileInlineHeight.value = null
        return
      }

      const visible = mobileVisibleMonths.value.some((month) =>
        options.adapter.isSameMonth(month, displayedMonth),
      )

      if (!visible) resetWindow(displayedMonth)
    },
    { immediate: true },
  )

  watch(
    [() => options.selection.value.start, () => options.selection.value.end],
    () => {
      if (!options.isMobileScroll.value) return
      const anchorMonth =
        options.selection.value.start ?? options.displayedMonth.value

      // The computed window tracks availability. Internal picks retain the
      // current scroll anchor while filtering and refilling surrounding months.
      if (options.selectionChangeOrigin.value === 'internal') return

      resetWindow(anchorMonth)
    },
  )

  watch(
    options.months,
    () => {
      mobileInlineHeight.value = null
    },
    { flush: 'sync' },
  )

  watch(options.columns, () => {
    if (options.isMobileScroll.value) resetWindow(options.displayedMonth.value)
  })

  watch(options.availability.constraints, () => {
    if (!options.isMobileScroll.value) return

    resetWindow(options.displayedMonth.value)
  })

  watch(mobileVisibleMonths, () => {
    if (!options.isMobileScroll.value || mobileMutating.value) return
    const reference = captureMonthScrollReference()
    void nextTick(() => restoreMonthScrollReference(reference))
  })

  onBeforeUnmount(() => {
    if (!scrollFrame) return
    cancelAnimationFrame(scrollFrame)
  })

  return {
    containerRef,
    monthsTrackRef,
    setMonthsTrackRef,
    visibleMonths,
    next,
    prependMobileMonths,
    appendMobileMonths,
    loneMonthKeys,
    monthsTrackKey,
    monthsStyle,
    onMonthsScroll,
    onMonthsWheel,
    onMonthsTouchStart,
    onMonthsTouchEnd,
    resetWindow,
    scrollMonthIntoView,
    handleMonthsRendered,
  }
}
