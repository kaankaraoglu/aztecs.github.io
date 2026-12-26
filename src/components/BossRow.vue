<template>
  <div class="boss-line">
    <span class="boss-status">
      <DifficultyPip
        v-for="tier in tiers"
        :key="tier.difficulty"
        :difficulty="tier.difficulty"
        :active="!!boss[tier.difficulty]"
        :title="tier.title"
        role="img"
        :aria-label="`${tier.title}: ${boss[tier.difficulty] ? 'killed' : 'not killed'}`"
        >{{ tier.label }}</DifficultyPip
      >
    </span>
    <div
      :class="[
        'boss-entry',
        {
          expandable: hasRoster,
          killed: boss.normal || boss.heroic || boss.mythic,
          'in-progress': !boss.normal && !boss.heroic && !boss.mythic && boss.bestPercent != null,
        },
      ]"
    >
      <span
        v-if="progressBar"
        class="difficulty-bar"
        :class="progressBar.difficulty"
        :style="{ width: progressBar.width }"
      ></span>
      <div
        class="boss-row"
        :tabindex="hasRoster ? 0 : undefined"
        :role="hasRoster ? 'button' : undefined"
        :aria-expanded="hasRoster ? String(expanded) : undefined"
        :aria-label="
          hasRoster ? `${boss.name} ${boss.killedAt ? 'kill' : 'best pull'} roster` : undefined
        "
        @click="hasRoster && toggle()"
        @keydown.enter.prevent="hasRoster && toggle()"
        @keydown.space.prevent="hasRoster && toggle()"
      >
        <span class="boss-name">{{ boss.name }}</span>
        <span class="meta-best">{{
          boss.bestPercent != null ? `Best: ${boss.bestPercent.toFixed(1)}%` : ''
        }}</span>
        <span class="meta-pulls">{{ pullsText }}</span>
        <span class="meta-date">{{ boss.killedAt ? formatDate(boss.killedAt) : '' }}</span>
        <span class="meta-raiders">{{ hasRoster ? `${rosterSize} raiders` : '' }}</span>
        <ExpandCaret :open="expanded" :class="{ hidden: !hasRoster }" />
      </div>
      <div class="roster-wrapper" :class="{ expanded: expanded }">
        <div
          v-if="revealed && hasRoster"
          class="roster-inner"
          :inert="!expanded || undefined"
          :aria-hidden="!expanded"
        >
          <RosterList
            class="roster-panel"
            :tanks="boss.roster?.tanks"
            :healers="boss.roster?.healers"
            :dps="boss.roster?.dps"
            :linked="true"
            :show-icons="true"
            :tooltip-fn="playerTooltip"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import DifficultyPip from '@/components/DifficultyPip.vue'
import ExpandCaret from '@/components/ExpandCaret.vue'
import RosterList from '@/components/RosterList.vue'
import { useAnalytics } from '@/composables/useAnalytics'

const { trackEvent } = useAnalytics()

const props = defineProps({
  /** @type {import('vue').PropType<import('@/composables/useProgression.js').Boss>} */
  boss: { type: Object, required: true },
  showMythic: { type: Boolean, default: false },
  mythicFlex: { type: Boolean, default: false },
})

const expanded = ref(false)
// The roster mounts on first expand and stays mounted, so the collapse transition
// has something to shrink. `inert` keeps a hidden one out of the tab order.
const revealed = ref(false)

const mythicLabel = computed(() => (props.mythicFlex ? 'MX' : 'M'))

const tiers = computed(() => [
  { difficulty: 'normal', label: 'N', title: 'Normal' },
  { difficulty: 'heroic', label: 'HC', title: 'Heroic' },
  ...(props.showMythic
    ? [
        {
          difficulty: 'mythic',
          label: mythicLabel.value,
          title: props.mythicFlex ? 'Mythic Flex' : 'Mythic',
        },
      ]
    : []),
])

const rosterSize = computed(() => {
  const r = props.boss.roster
  return (r?.tanks?.length || 0) + (r?.healers?.length || 0) + (r?.dps?.length || 0)
})

const hasRoster = computed(() => rosterSize.value > 0)

const pullsText = computed(() => {
  const p = props.boss.pullsByDifficulty
  if (!p) return ''
  const labels = { normal: 'N', heroic: 'HC', mythic: mythicLabel.value }
  const parts = ['normal', 'heroic', 'mythic']
    .filter((d) => p[d])
    .map((d) => `${p[d]} ${labels[d]}`)
  return parts.length ? `Pulls: ${parts.join(' & ')}` : ''
})

/**
 * `bestPercent` is the boss health left on the best pull, so a 10% best is 90%
 * of the way to a kill. Fill the bar with the progress, not the remainder.
 */
const progressBar = computed(() => {
  const { boss } = props
  if (boss.bestPercent == null) return null
  const difficulty = ['normal', 'heroic', 'mythic'].find((d) => !boss[d])
  if (!difficulty) return null
  return { difficulty, width: `${Math.min(100, Math.max(0, 100 - boss.bestPercent))}%` }
})

function toggle() {
  expanded.value = !expanded.value
  if (expanded.value) {
    revealed.value = true
    trackEvent('select_content', { content_type: 'boss_roster', item_id: props.boss.name })
  }
}

function ordinalSuffix(day) {
  if (day > 3 && day < 21) return 'th'
  const suffixes = ['th', 'st', 'nd', 'rd']
  return suffixes[day % 10] || 'th'
}

function formatDate(isoString) {
  const d = new Date(isoString)
  const month = d.toLocaleDateString('en-US', { month: 'long' })
  const day = d.getDate()
  const year = d.getFullYear()
  const dayLabel = `${month} ${day}${ordinalSuffix(day)}`
  // Older tiers are reachable through the collapsible rows, so a bare
  // "March 29th" no longer says which year the kill happened.
  return year === new Date().getFullYear() ? dayLabel : `${dayLabel} ${year}`
}

const CLASS_DISPLAY = {
  'death-knight': 'Death Knight',
  'demon-hunter': 'Demon Hunter',
  druid: 'Druid',
  evoker: 'Evoker',
  hunter: 'Hunter',
  mage: 'Mage',
  monk: 'Monk',
  paladin: 'Paladin',
  priest: 'Priest',
  rogue: 'Rogue',
  shaman: 'Shaman',
  warlock: 'Warlock',
  warrior: 'Warrior',
}

function playerTooltip(player) {
  if (player.name.toLowerCase() === 'mxk') {
    return `The worst ${CLASS_DISPLAY[player.class] || player.class} ever`
  }
  return player.spec
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/_variables.scss' as *;
@use '@/assets/styles/tokens' as *;

.boss-line {
  display: flex;
  align-items: stretch;
  gap: $space-2;

  > .boss-status {
    flex-shrink: 0;
    align-self: stretch;

    .pip {
      height: auto;
      width: 2.6rem;
      align-self: stretch;
    }
  }

  > .boss-entry {
    flex: 1;
    min-width: 0;
    border-radius: $radius-md;
    overflow: hidden;
  }
}

/* ── Boss rows ── */
.boss-entry {
  position: relative;
  background: $surface-2;
  transition: background $duration-fast;

  .difficulty-bar {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    transition: width 0.5s ease;
    pointer-events: none;

    &.normal {
      background: rgba($quality-rare, 0.25);
    }
    &.heroic {
      background: rgba($quality-epic, 0.3);
    }
    &.mythic {
      background: rgba($quality-legendary, 0.25);
    }
  }

  &:hover {
    background: $surface-3;
  }

  &.expandable .boss-row {
    cursor: pointer;
  }
}

.boss-row {
  position: relative;
  display: grid;
  grid-template-columns:
    [name] minmax(0, 1fr)
    [best] max-content
    [pulls] max-content
    [date] max-content
    [raiders] max-content
    [caret] 0.7rem;
  align-items: center;
  gap: 1.2rem;
  padding: 0.7rem 0.75rem;
  min-height: 3rem;
  font-size: 0.75em;

  .boss-name {
    font-size: 1.33em;
  }

  .expand-caret.hidden {
    visibility: hidden;
  }

  .meta-best,
  .meta-date,
  .meta-raiders,
  .meta-pulls {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: left;
  }

  .meta-best:not(:empty)::before,
  .meta-pulls:not(:empty)::before,
  .meta-date:not(:empty)::before,
  .meta-raiders:not(:empty)::before {
    content: '|';
    margin-right: 1.2rem;
    color: $color-text-muted;
    opacity: 0.3;
  }

  @container raidbox (max-width: 560px) {
    grid-template-columns:
      [name] minmax(0, 1fr)
      [best] max-content
      [date] max-content
      [raiders] max-content
      [caret] 0.7rem;
    .meta-pulls {
      display: none;
    }
  }
  @container raidbox (max-width: 480px) {
    grid-template-columns:
      [name] minmax(0, 1fr)
      [best] max-content
      [date] max-content
      [caret] 0.7rem;
    .meta-raiders {
      display: none;
    }
  }
  @container raidbox (max-width: 420px) {
    grid-template-columns:
      [name] minmax(0, 1fr)
      [date] max-content
      [caret] 0.7rem;
    .meta-best {
      display: none;
    }
  }
  @container raidbox (max-width: 360px) {
    grid-template-columns:
      [name] minmax(0, 1fr)
      [caret] 0.7rem;
    .meta-date {
      display: none;
    }
  }

  @include tablet-sm {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-auto-flow: row;
    gap: 0.2rem 0.5rem;
    padding: 0.6rem 0.6rem;
    min-height: 2.6rem;

    .boss-name {
      grid-row: 1;
      grid-column: 1;
    }
    .expand-caret {
      grid-row: 1;
      grid-column: 2;
    }
    .meta-best,
    .meta-pulls,
    .meta-date,
    .meta-raiders {
      grid-row: 2;
      grid-column: 1 / -1;
      text-align: left;
      opacity: 0.5;
      font-size: 0.95em;

      &:empty {
        display: none;
      }

      &::before {
        display: none;
      }
    }
  }
}

.boss-status {
  display: flex;
  gap: 3px;
  flex-shrink: 0;

  @include tablet-sm {
    order: -1;
  }
}

.boss-name {
  font-weight: 500;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ── Roster ── */
.roster-panel {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.3rem 0.6rem 0.5rem 3rem;
  border-top: 1px solid rgba(var(--t-text-primary-rgb), 0.03);

  @include tablet-sm {
    padding-left: 0.5rem;
  }
}

.roster-panel :deep(.player) {
  font-size: 0.8em;
  transition: opacity 0.15s;
}

/* The roster opens and shuts by transitioning its own height. The older
   `grid-template-rows: 0fr -> 1fr` trick cannot work here: the wrapper's
   height is indefinite, so both track sizes resolve to the roster's minimum
   contribution, and the only way to force that to zero -- making the inner
   element a scroll container with `overflow: hidden` -- zeroes the open
   state too, leaving the roster invisible. */
.roster-wrapper {
  height: 0;
  overflow: clip;
  transition: height $duration-normal $ease-out;

  &.expanded {
    height: auto;
  }
}

/* `height: auto` only interpolates where `interpolate-size` is supported.
   Elsewhere, fall back to a capped max-height so the reveal still animates. */
@supports (interpolate-size: allow-keywords) {
  .roster-wrapper {
    interpolate-size: allow-keywords;
  }
}

@supports not (interpolate-size: allow-keywords) {
  .roster-wrapper {
    height: auto;
    max-height: 0;
    transition: max-height $duration-normal $ease-out;

    &.expanded {
      max-height: 30rem;
    }
  }
}
</style>
