import type { PropType } from 'vue'
import { defineComponent } from 'vue'

import {
  VChip,
  VList,
  VListItem,
  VListItemTitle,
  VSlideGroup,
  VSlideGroupItem,
} from 'vuetify/components'

import type { PresetRange } from '@/types'

export const VAdvancedDatePresets = defineComponent({
  name: 'VAdvancedDatePresets',

  props: {
    presets: {
      type: Array as PropType<PresetRange<unknown>[]>,
      default: () => [],
    },
    disabled: Boolean,
    stacked: Boolean,
    isActive: {
      type: Function as PropType<(preset: PresetRange<unknown>) => boolean>,
      required: true,
    },
    isDisabled: {
      type: Function as PropType<(preset: PresetRange<unknown>) => boolean>,
      required: true,
    },
  },

  emits: {
    select: (_preset: PresetRange<unknown>) => true,
  },

  setup(props, { emit, slots }) {
    function resolvePreset(preset: PresetRange<unknown>) {
      const active = props.isActive(preset)
      const disabled = props.disabled || props.isDisabled(preset)
      const slotName = preset.slot ? `preset-${preset.slot}` : 'preset'
      const slot = slots[slotName] ?? slots.preset
      const onClick = () => {
        if (!disabled) emit('select', preset)
      }

      return {
        active,
        disabled,
        onClick,
        content: slot?.({
          preset,
          active,
          disabled,
          props: { disabled, onClick },
        }),
      }
    }

    // Above the calendar a full list would push the dates off a phone screen,
    // so stacked pickers offer the presets as one scrollable row of chips.
    function renderChips() {
      return (
        <VSlideGroup
          class="v-advanced-date-picker__presets"
          modelValue={props.presets.find(props.isActive)?.label}
        >
          {props.presets.map((preset) => {
            const { active, disabled, onClick, content } =
              resolvePreset(preset)

            return (
              <VSlideGroupItem key={preset.label} value={preset.label}>
                <VChip
                  {...({
                    class: 'v-advanced-date-picker__preset',
                    tag: 'button',
                    type: 'button',
                    color: active
                      ? 'var(--v-advanced-date-picker-color)'
                      : undefined,
                    disabled,
                    'aria-pressed': active,
                    onClick,
                  } as any)}
                >
                  {content ?? preset.label}
                </VChip>
              </VSlideGroupItem>
            )
          })}
        </VSlideGroup>
      )
    }

    return () => {
      if (!props.presets.length) return null
      if (props.stacked) return renderChips()

      return (
        <VList class="v-advanced-date-picker__presets" density="compact" nav>
          {props.presets.map((preset) => {
            const { active, disabled, onClick, content } =
              resolvePreset(preset)

            return (
              <VListItem
                key={preset.label}
                active={active}
                color="var(--v-advanced-date-picker-color)"
                disabled={disabled}
                minHeight={32}
                class="v-advanced-date-picker__preset"
                onClick={onClick}
              >
                {content ?? <VListItemTitle>{preset.label}</VListItemTitle>}
              </VListItem>
            )
          })}
        </VList>
      )
    }
  },
})
