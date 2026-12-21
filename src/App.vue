<script setup lang="ts">
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import BasicLayout from '@/layouts/BasicLayout.vue'
import { antdTheme } from '@/styles/antdTheme'

dayjs.locale('zh-cn')
</script>

<template>
  <a-config-provider :theme="antdTheme" :locale="zhCN">
    <BasicLayout />
  </a-config-provider>
</template>