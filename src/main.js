import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'

import PrimeVue from 'primevue/config'
import Aura from '@primeuix/themes/aura'
import router from './router'
import 'primeicons/primeicons.css'
import PrimeVueComponents from './plugins/primevue'
import ToastService from 'primevue/toastservice'
import Tooltip from 'primevue/tooltip'

const app = createApp(App)
app.use(PrimeVue, {
  theme: {
    preset: Aura,
  },
})

app.use(router)
app.use(PrimeVueComponents)
app.directive('tooltip', Tooltip)
app.use(ToastService)

app.mount('#app')
