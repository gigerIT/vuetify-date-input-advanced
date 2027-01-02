import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'

const loadPaths = [process.cwd(), 'node_modules']

function compileStyles(source: string) {
  return compileString(source, { loadPaths }).css
}

function extractRule(css: string, selector: string) {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`${escapedSelector}\\s*\\{[^}]+\\}`).exec(css)

  if (!match) {
    throw new Error(`Could not find CSS rule for ${selector}`)
  }

  return match[0]
}

describe('Sass variables', () => {
  it('emits default picker variables from the styles entry', () => {
    const css = compileStyles("@use 'styles';")
    const dayRule = extractRule(css, '.v-advanced-date-picker__day')
    const selectedDisabledRule = extractRule(
      css,
      '.v-advanced-date-picker__day--selected-disabled',
    )
    const weekdayRule = extractRule(css, '.v-advanced-date-picker__weekday')
    const weekNumberRule = extractRule(
      css,
      '.v-advanced-date-picker__week-number',
    )

    expect(css).toContain('--v-advanced-date-cell-size: 44px;')
    expect(css).toContain(
      '--v-advanced-date-day-size: calc(var(--v-advanced-date-cell-size) - 2px);',
    )
    expect(css).toContain(
      '--v-advanced-date-day-inset: calc((var(--v-advanced-date-cell-size) - var(--v-advanced-date-day-size)) / 2);',
    )
    expect(css).toContain('--v-advanced-date-month-slide-duration: 0.36s;')
    expect(css).toContain(
      '--v-advanced-date-month-slide-easing: cubic-bezier(0.4, 0, 0.2, 1);',
    )
    expect(css).toContain('--v-advanced-date-preset-width: 220px;')
    expect(dayRule).toContain('font-size: 0.875rem;')
    expect(dayRule).toContain('font-weight: 500;')
    expect(selectedDisabledRule).toContain('opacity: 1;')
    expect(weekdayRule).toContain(
      'color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));',
    )
    expect(weekdayRule).not.toContain('opacity:')
    expect(weekNumberRule).toContain(
      'color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));',
    )
    expect(weekNumberRule).not.toContain('opacity:')
  })

  it('allows package variable overrides through the styles entry', () => {
    const css = compileStyles(`
      @use 'styles' with (
        $advanced-date-picker-cell-size: 48px,
        $advanced-date-picker-month-slide-duration: 0.32s,
        $advanced-date-picker-month-slide-easing: linear,
        $advanced-date-picker-header-padding: 4px 8px,
        $advanced-date-picker-preset-width: 260px,
        $advanced-date-picker-day-font-weight: 600,
        $advanced-date-picker-week-label-color: rgb(10, 20, 30)
      );
    `)
    const dayRule = extractRule(css, '.v-advanced-date-picker__day')
    const weekdayRule = extractRule(css, '.v-advanced-date-picker__weekday')
    const weekNumberRule = extractRule(
      css,
      '.v-advanced-date-picker__week-number',
    )

    expect(css).toContain('--v-advanced-date-cell-size: 48px;')
    expect(css).toContain('--v-advanced-date-month-slide-duration: 0.32s;')
    expect(css).toContain('--v-advanced-date-month-slide-easing: linear;')
    expect(css).toContain('--v-advanced-date-preset-width: 260px;')
    expect(extractRule(css, '.v-advanced-date-picker__header')).toContain(
      'padding: 4px 8px;',
    )
    expect(dayRule).toContain('font-weight: 600;')
    expect(weekdayRule).toContain('color: rgb(10, 20, 30);')
    expect(weekdayRule).not.toContain('opacity:')
    expect(weekNumberRule).toContain('color: rgb(10, 20, 30);')
    expect(weekNumberRule).not.toContain('opacity:')
  })

  it('inherits defaults from configured Vuetify Sass variables', () => {
    const css = compileStyles(`
      @use 'vuetify/settings' with (
        $date-picker-month-day-size: 50px,
        $button-font-weight: 700
      );

      @use 'styles';
    `)
    const dayRule = extractRule(css, '.v-advanced-date-picker__day')

    expect(css).toContain('--v-advanced-date-cell-size: 50px;')
    expect(dayRule).toContain('font-weight: 700;')
  })

  it.each([
    ['comfortable', '.v-advanced-date-picker--density-comfortable', 4],
    ['compact', '.v-advanced-date-picker--density-compact', 8],
    [
      'stacked compact',
      '.v-advanced-date-picker--density-compact.v-advanced-date-picker--stacked',
      4,
    ],
  ])('shrinks the configured cell size for %s', (_name, selector, step) => {
    // Apps can load the variables alone next to the prebuilt stylesheet.
    const css = compileStyles(
      "@use 'styles/variables' with ($advanced-date-picker-cell-size: 48px);",
    )

    expect(css).toContain('--_v-advanced-date-cell-size: 48px;')
    expect(extractRule(css, `:where(${selector}) > *`)).toContain(
      `--v-advanced-date-cell-size: calc(var(--_v-advanced-date-cell-size) - ${step}px);`,
    )
  })

  it('resolves configured colors on :root and again on the picker', () => {
    const css = compileStyles(`
      @use 'styles/variables' with (
        $advanced-date-picker-color: rgb(var(--v-theme-secondary)),
        $advanced-date-picker-range-bg: color-mix(in srgb, var(--v-advanced-date-picker-color) 30%, transparent)
      );
    `)
    const [root, ...pickerRules] = css.split('@container')
    const picker = pickerRules.join()

    for (const declaration of [
      '--v-advanced-date-picker-color: rgb(var(--v-theme-secondary));',
      '--v-advanced-date-range-bg: color-mix(in srgb, var(--v-advanced-date-picker-color) 30%, transparent);',
    ]) {
      expect(root).toContain(` ${declaration}`)
      expect(picker).toContain(` ${declaration}`)
    }
  })

  it('narrows the slide distance only for a step by one month', () => {
    const css = compileStyles(
      "@use 'styles/variables' with ($advanced-date-picker-month-slide-distance: 50px);",
    )
    const [root, ...queries] = css.split('@container')
    const name = '--v-advanced-date-month-slide-distance'

    // Apps read and override the one on :root.
    expect(root).toContain(` ${name}: 50px;`)

    const rules = queries.filter((query) => query.includes(` ${name}: 50px;`))
    expect(rules).toHaveLength(1)
    expect(rules[0]).toContain(`style(${name}: var(--_${name.slice(2)}))`)
    expect(rules[0]).toContain(
      ':where(.v-advanced-date-picker__months--step) > *',
    )
  })

  it('wraps desktop months without outweighing one app class', () => {
    const css = compileStyles(
      "@use 'styles' with ($advanced-date-picker-week-number-column-width: 40px);",
    )
    const desktop =
      ':where(.v-advanced-date-picker:not(.v-advanced-date-picker--stacked))'

    for (const element of ['body', 'months-track']) {
      expect(
        extractRule(css, `${desktop} .v-advanced-date-picker__${element}`),
      ).toContain('flex-wrap: wrap;')
    }
    expect(
      extractRule(
        css,
        `${desktop} .v-advanced-date-picker__month:has(.v-advanced-date-picker__week-label)`,
      ),
    ).toContain('40px;')
    // Cells shrink to 8px below their size, but not below 36px, before months wrap.
    const month = extractRule(css, `${desktop} .v-advanced-date-picker__month`)
    expect(month).toContain('var(--v-advanced-date-cell-size) - 8px')
    expect(month).toContain('36px')
    // Wrapped months must stay reachable where a menu limits the height, without
    // a scrollbar that takes width from them.
    const scroller = extractRule(
      css,
      '.v-advanced-date-picker:where(:not(.v-advanced-date-picker--stacked))',
    )
    expect(scroller).toContain('overflow-y: auto;')
    expect(scroller).toContain('scrollbar-width: none;')
    // Apps hide or resize the presets with one class.
    expect(css).not.toContain('.v-advanced-date-picker__presets.v-list')
    // In a container narrower than one month, cells shrink.
    for (const element of ['day-cell', 'day-placeholder']) {
      expect(
        extractRule(css, `.v-advanced-date-picker__${element}`),
      ).not.toContain('min-inline-size: var(--v-advanced-date-cell-size)')
    }
  })

  it('asks for full cells in a day cell, whatever gap the weekdays have', () => {
    const css = compileStyles(
      "@use 'styles' with ($advanced-date-picker-weekday-gap: 8px);",
    )

    expect(css).toContain('column-gap: 8px;')
    // The gap would add to the width of anything generated in this row.
    expect(css).not.toMatch(/__weekday-row::?(before|after)/)
    const cell = extractRule(
      css,
      ':where(.v-advanced-date-picker:not(.v-advanced-date-picker--stacked)) .v-advanced-date-picker__day-cell:where(:has(> .v-advanced-date-picker__day-probe))',
    )
    expect(cell).toContain('contain: inline-size;')
    expect(cell).toContain(
      'contain-intrinsic-inline-size: var(--v-advanced-date-cell-size);',
    )
  })
})
