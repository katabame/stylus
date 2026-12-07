import Theme from 'vitepress/theme'
import { inBrowser } from 'vitepress'
import '../style/main.css'
import '../style/vars.css'
import 'uno.css'
import Runkit from '../components/Runkit.vue'

if (inBrowser)
  import('./pwa')

export default {
  extends: Theme,
  enhanceApp({ app }) {
    app.component('Runkit', Runkit)
  }
}

