<template>
  <div class="raid-progression">
    <template v-if="!raids.length">
      <div class="skeleton-pills">
        <Skeleton class="h-14 w-[120px]" />
        <Skeleton class="h-14 w-[120px]" />
        <Skeleton class="h-14 w-[120px]" />
      </div>
      <Skeleton class="h-0.5 w-full" />
      <div class="skeleton-bosses">
        <Skeleton v-for="i in 5" :key="i" class="h-9 w-full" />
      </div>
    </template>
    <template v-else>
      <div class="box-header">
        <h3 class="box-title">Raids</h3>
        <div class="box-header-actions">
          <p v-if="formattedUpdated" class="box-updated">Updated {{ formattedUpdated }}</p>
          <RefreshDataButton v-if="canRefresh" />
        </div>
      </div>
      <div class="instances">
        <div v-for="raid in raids" :key="raid.name" class="instance difficulty-section">
          <button
            type="button"
            class="instance-toggle"
            :aria-expanded="String(isRaidOpen(raid))"
            @click="toggleRaid(raid)"
          >
            <span class="instance-name">{{ raid.name }}</span>
            <span class="instance-summary">
              <DifficultyPip
                v-for="tally in raidTallies(raid)"
                :key="tally.difficulty"
                :difficulty="tally.difficulty"
                :active="tally.killed > 0"
                :class="['tally', { placeholder: tally.placeholder }]"
                :title="tally.title"
                :aria-hidden="tally.placeholder || undefined"
                ><template v-if="!tally.placeholder"
                  >{{ tally.killed }}/{{ tally.total }} {{ tally.label }}</template
                ></DifficultyPip
              >
            </span>
            <ExpandCaret class="instance-caret" :open="isRaidOpen(raid)" />
          </button>
          <div v-show="isRaidOpen(raid)" class="boss-list">
            <BossRow
              v-for="boss in raid.bosses"
              :key="boss.name"
              :boss="boss"
              :show-mythic="hasMythicTally(raid)"
              :mythic-flex="raid.mythicFlex"
            />
          </div>
        </div>
      </div>

      <div class="footer-links">
        <a
          class="footer-link"
          :href="latestReport || 'https://www.warcraftlogs.com/guild/eu/alakir/aztecs'"
          target="_blank"
          rel="noopener noreferrer"
          @click="
            trackEvent('click', {
              link_type: 'external',
              link_url: latestReport || 'https://www.warcraftlogs.com/guild/eu/alakir/aztecs',
              link_text: latestReport ? 'Latest Log' : 'Warcraft Logs',
            })
          "
        >
          {{ latestReport ? 'Latest Log' : 'Warcraft Logs' }}
        </a>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, reactive } from 'vue'
import RefreshDataButton from '@/components/RefreshDataButton.vue'
import BossRow from '@/components/BossRow.vue'
import DifficultyPip from '@/components/DifficultyPip.vue'
import ExpandCaret from '@/components/ExpandCaret.vue'
import { Skeleton } from '@/components/ui/skeleton'
import { useAnalytics } from '@/composables/useAnalytics'
import { formatUpdatedAt } from '@/lib/format'

const { trackEvent } = useAnalytics()

const props = defineProps({
  raids: {
    type: Array,
    required: true,
  },
  summary: {
    type: Object,
    required: true,
  },
  latestReport: {
    type: String,
    default: null,
  },
  lastUpdated: {
    type: String,
    default: null,
  },
})

// Without a worker to call, the button would do nothing when clicked.
const canRefresh = !!import.meta.env.VITE_REFRESH_WORKER_URL

const formattedUpdated = computed(() => formatUpdatedAt(props.lastUpdated))

/** Raid name → open state the user picked by clicking its header. */
const expandedRaids = reactive({})

/** Raids not yet cleared on heroic start open; heroic-cleared ones start collapsed. */
function isRaidOpen(raid) {
  if (raid.name in expandedRaids) return expandedRaids[raid.name]
  return !raid.bosses.every((b) => b.heroic)
}

function toggleRaid(raid) {
  expandedRaids[raid.name] = !isRaidOpen(raid)
  if (expandedRaids[raid.name]) {
    trackEvent('select_content', { content_type: 'raid_instance', item_id: raid.name })
  }
}

/** True when any raid on the page shows a mythic tally, so every row reserves it. */
const showsMythicTally = computed(
  () => props.summary.mythic > 0 || props.raids.some((r) => r.mythicFlex),
)

function hasMythicTally(raid) {
  return props.summary.mythic > 0 || !!raid.mythicFlex
}

/**
 * One entry per tally column, in the same order for every raid. A raid with no
 * mythic tier still gets a `placeholder` entry so its N and HC pips sit in the
 * same columns as the rows that do have one.
 */
function raidTallies(raid) {
  const total = raid.bosses.length
  const tallies = [
    { difficulty: 'normal', label: 'N', title: 'Normal' },
    { difficulty: 'heroic', label: 'HC', title: 'Heroic' },
  ]
  if (showsMythicTally.value) {
    tallies.push(
      hasMythicTally(raid)
        ? {
            difficulty: 'mythic',
            label: raid.mythicFlex ? 'MX' : 'M',
            title: raid.mythicFlex ? 'Mythic Flex' : 'Mythic',
          }
        : { difficulty: 'mythic', placeholder: true },
    )
  }
  return tallies.map((t) => ({
    ...t,
    total,
    killed: t.placeholder ? 0 : raid.bosses.filter((b) => b[t.difficulty]).length,
  }))
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/_variables.scss' as *;
@use '@/assets/styles/tokens' as *;

.raid-progression {
  text-align: left;
  min-width: 0;
  overflow: hidden;
  container-type: inline-size;
  container-name: raidbox;

  .box-header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: $space-3;
    margin-bottom: 0.75rem;
  }

  .box-header-actions {
    display: flex;
    align-items: baseline;
    gap: $space-3;
  }

  .box-title {
    margin: 0;
    font-size: 0.8em;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: $accent-color;
  }

  .box-updated {
    margin: 0;
    font-size: 0.7em;
    color: $color-text-muted;
    text-align: right;
    opacity: 0.6;
  }

  /* ── Skeleton ── */
  .skeleton-pills {
    display: flex;
    gap: $space-2;
    margin-bottom: $space-4;
  }

  .skeleton-bosses {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  /* ── Instances list ── */
  .instances {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .difficulty-section {
    break-inside: avoid;
    // Column flex rather than margins so the 0.3rem below the heading is
    // skipped when the boss list is collapsed away. Raid-to-raid spacing is the
    // parent's gap alone; a margin here stacked on top of it.
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }

  .instance-name {
    margin: 0;
    font-size: 0.8em;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: $accent-color;
    padding-left: 0.15rem;
  }

  .instance-toggle {
    display: flex;
    align-items: center;
    gap: $space-3;
    width: 100%;
    padding: 0.5rem 0.6rem;
    background: $surface-2;
    border: none;
    border-radius: $radius-md;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: background $duration-fast;

    &:hover {
      background: $surface-3;
    }

    .instance-name {
      margin: 0;
      flex: 1;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .instance-caret {
      flex-shrink: 0;
    }

    // Fixed-width tallies plus the raid name leave nothing on a phone, so drop
    // the tallies onto their own line the way .boss-row already does.
    @include tablet-sm {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      row-gap: 0.35rem;

      .instance-name {
        grid-column: 1;
      }

      .instance-caret {
        grid-column: 2;
        grid-row: 1;
      }

      .instance-summary {
        grid-column: 1 / -1;
        justify-content: start;
      }
    }
  }

  // Equal-width columns rather than shrink-to-fit, so the tallies line up down
  // the list. `1` is a narrower glyph than the other digits, which was enough on
  // its own to knock "1/1 N" out of line with "6/6 N".
  .instance-summary {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(3.6rem, auto);
    gap: 3px;
    flex-shrink: 0;

    // The pips drop to 0.6em here, so the column floor comes down with them.
    @include tablet-sm {
      grid-auto-columns: minmax(3.3rem, auto);
    }
  }

  .tally {
    width: auto;
    padding: 0 0.4rem;
    letter-spacing: 0.02em;
    font-variant-numeric: tabular-nums;

    &.placeholder {
      visibility: hidden;
    }
  }

  .boss-list {
    display: flex;
    flex-direction: column;
    gap: $space-2;
  }

  /* ── Footer ── */
  .footer-links {
    display: flex;
    gap: 0.5rem;
    margin-top: 0.85rem;
  }

  .footer-link {
    flex: 1 1 0;
    text-align: center;
    font-size: 0.8em;
    font-weight: 600;
    color: $accent-color;
    text-decoration: none;
    padding: 0.9rem 0.85rem;
    border: 1px solid rgba(var(--t-accent-rgb), 0.3);
    border-radius: $radius-md;
    transition:
      background $duration-fast,
      border-color $duration-fast;

    &:hover {
      background: rgba(var(--t-accent-rgb), 0.1);
      border-color: rgba(var(--t-accent-rgb), 0.6);
    }
  }
}
</style>
