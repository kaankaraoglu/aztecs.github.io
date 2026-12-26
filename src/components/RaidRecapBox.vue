<template>
  <InfoBox class="raid-recap">
    <div class="recap-header">
      <h3 class="recap-title">Last Raid Night</h3>
      <p class="recap-date">{{ formattedDate }}</p>
      <a class="recap-link" :href="recap.report" target="_blank" rel="noopener noreferrer"
        >View Log</a
      >
    </div>
    <p class="recap-summary">{{ summary }}</p>
    <ul class="recap-bosses">
      <li
        v-for="boss in recap.bosses"
        :key="`${boss.name}-${boss.difficulty}`"
        :class="['recap-boss', { killed: boss.killed }]"
      >
        <span class="boss-result" role="img" :aria-label="boss.killed ? 'Killed' : 'Not killed'">{{
          boss.killed ? '✓' : '✗'
        }}</span>
        <span class="boss-name">{{ boss.name }}</span>
        <span :class="['boss-difficulty', boss.difficulty]">{{ difficultyLabel(boss) }}</span>
        <span class="boss-pulls">{{ pullsLabel(boss) }}</span>
      </li>
    </ul>
    <p v-if="recap.mostDeaths" class="recap-deaths">
      Most deaths:
      <span :class="['deaths-name', recap.mostDeaths.class]">{{ recap.mostDeaths.name }}</span
      >, {{ recap.mostDeaths.count }}
    </p>
  </InfoBox>
</template>

<script setup>
import { computed } from 'vue'
import InfoBox from '@/components/InfoBox.vue'

const props = defineProps({
  /** @type {import('vue').PropType<import('@/composables/useRaidRecap.js').RaidRecap>} */
  recap: { type: Object, required: true },
})

const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

const formattedDate = computed(() =>
  // Realm time, so a visitor in another time zone still sees the raid's own date.
  new Date(props.recap.startedAt).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'Europe/Paris',
  }),
)

const summary = computed(() => {
  const { bosses, pulls, durationMinutes } = props.recap
  const kills = bosses.filter((b) => b.killed).length
  const hours = Math.floor(durationMinutes / 60)
  const minutes = durationMinutes % 60
  return [
    `${plural(kills, 'boss', 'bosses')} killed`,
    plural(pulls, 'pull'),
    hours ? `${hours}h ${minutes}m` : `${minutes}m`,
  ].join(' · ')
})

function difficultyLabel({ difficulty, mythicFlex }) {
  if (difficulty === 'mythic') return mythicFlex ? 'Mythic Flex' : 'Mythic'
  return difficulty === 'heroic' ? 'Heroic' : 'Normal'
}

function pullsLabel({ pulls, bestPercent }) {
  const label = plural(pulls, 'pull')
  return bestPercent == null ? label : `${label}, best ${bestPercent.toFixed(1)}%`
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/_variables.scss' as *;
@use '@/assets/styles/tokens' as *;

.recap-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: $space-1 $space-3;
}

.raid-recap {
  text-align: left;
}

.recap-title {
  margin: 0;
  font-size: 0.8em;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: $accent-color;
}

.recap-date,
.recap-summary,
.recap-deaths {
  margin: 0;
  font-size: 0.9em;
  color: $color-text-muted;
}

.recap-link {
  margin-left: auto;
  font-size: 0.8em;
  font-weight: 600;
  color: $accent-color;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

.recap-summary {
  margin-top: $space-1;
}

.recap-bosses {
  list-style: none;
  margin: $space-4 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: $space-2 $space-10;
}

.recap-boss {
  display: grid;
  grid-template-columns: 1.2em minmax(0, auto) auto 1fr;
  align-items: baseline;
  gap: $space-2;
}

.boss-result {
  color: $color-red;

  .killed & {
    color: $color-text-primary;
  }
}

.boss-name {
  font-weight: 500;
}

.boss-difficulty {
  font-size: 0.8em;
  font-weight: 700;

  &.normal {
    color: $quality-rare;
  }

  &.heroic {
    color: $quality-epic;
  }

  &.mythic {
    color: $quality-legendary;
  }
}

.boss-pulls {
  text-align: right;
  font-size: 0.9em;
  color: $color-text-muted;
}

.deaths-name {
  font-weight: 700;
}
</style>
