<script setup lang="ts">
import BasicLayout from '@/layouts/BasicLayout.vue'
import { antdTheme } from '@/styles/antdTheme'
</script>

<template>
  <a-config-provider :theme="antdTheme">
    <BasicLayout />
  </a-config-provider>
</template>