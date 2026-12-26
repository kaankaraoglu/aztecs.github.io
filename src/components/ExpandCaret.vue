<template>
  <span :class="['expand-caret', { open }]">&#9662;</span>
</template>

<script setup>
defineProps({
  open: { type: Boolean, default: false },
})
</script>

<style lang="scss" scoped>
.expand-caret {
  opacity: 0.25;
  font-size: 0.9em;
  transition: transform 0.2s;
  line-height: 1;
  text-align: center;

  &.open {
    transform: rotate(180deg);
  }
}
</style>
