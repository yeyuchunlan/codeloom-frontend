import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

import {
  ConfigProvider,
  DatePicker,
  Drawer,
  Dropdown,
  Form,
  Image,
  InputNumber,
  Menu,
  Modal,
  Pagination,
  Popconfirm,
  Popover,
  Select,
  Table,
  Tooltip,
  cssinjs,
} from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
import '@/styles/tokens.css'
import '@/styles/base.css'
import '@/styles/motion.css'
import '@/styles/antd.css'

import '@/access'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(cssinjs.StyleProvider)
;[ConfigProvider, DatePicker, Drawer, Dropdown, Form, Image, InputNumber, Menu, Modal, Pagination, Popconfirm, Popover, Select, Table, Tooltip].forEach(
  (component) => app.use(component),
)

app.mount('#app')
