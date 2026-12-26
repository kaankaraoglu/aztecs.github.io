<template>
  <span :class="['pip', difficulty, { active }]"><slot /></span>
</template>

<script setup>
defineProps({
  /** @type {import('vue').PropType<'normal' | 'heroic' | 'mythic'>} */
  difficulty: { type: String, required: true },
  active: { type: Boolean, default: false },
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/_variables.scss' as *;
@use '@/assets/styles/tokens' as *;

.pip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.7rem;
  height: 1.3rem;
  border-radius: $radius-sm;
  font-size: 0.65em;
  font-weight: 700;
  background: rgba(var(--t-text-primary-rgb), 0.03);
  // 0.15 alpha was below the contrast floor even for decorative text.
  color: rgba(var(--t-text-primary-rgb), 0.45);
  transition:
    background $duration-fast,
    color $duration-fast;

  &.normal.active {
    background: rgba($quality-rare, 0.18);
    color: $quality-rare;
  }
  &.heroic.active {
    background: rgba($quality-epic, 0.25);
    color: $quality-epic;
  }
  &.mythic.active {
    background: rgba($quality-legendary, 0.2);
    color: $quality-legendary;
  }

  @include tablet-sm {
    width: 1.5rem;
    height: 1.1rem;
    font-size: 0.6em;
  }
}
</style>
