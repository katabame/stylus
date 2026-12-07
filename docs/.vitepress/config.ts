import { fileURLToPath } from 'url'
import fg from 'fast-glob'
import { defineConfig } from 'vitepress'
import { withPwa } from '@vite-pwa/vitepress'
import { version } from '../../package.json'
import {
  contributing,
  font,
  github,
  googleapis,
  gstatic,
  ogImage,
  ogUrl,
  pwaFontStylesRegex,
  pwaFontsRegex,
  releases,
  stylusDescription,
  stylusName,
  stylusShortName,
} from './meta'

export default withPwa(defineConfig({
  lang: 'en-US',
  title: stylusName,
  description: stylusDescription,
  head: [
    ['meta', { name: 'theme-color', content: '#ffffff' }],
    ['link', { rel: 'icon', href: '/logo.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'alternate icon', href: '/favicon.ico', type: 'image/png', sizes: '16x16' }],
    ['meta', { name: 'author', content: `${stylusName} contributors` }],
    ['meta', { name: 'keywords', content: 'css, preprocessor, stylus, styl, stylesheet, css3' }],
    ['meta', { property: 'og:title', content: stylusName }],
    ['meta', { property: 'og:description', content: stylusDescription }],
    ['meta', { property: 'og:url', content: ogUrl }],
    ['meta', { property: 'og:image', content: ogImage }],
    ['meta', { name: 'twitter:title', content: stylusName }],
    ['meta', { name: 'twitter:description', content: stylusDescription }],
    ['meta', { name: 'twitter:image', content: ogImage }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['link', { rel: 'preconnect', href: googleapis }],
    ['link', { rel: 'preconnect', href: gstatic, crossorigin: '' }],
    ['link', { href: font, rel: 'stylesheet' }],
    ['link', { rel: 'mask-icon', href: '/logo.svg', color: '#ffffff' }],
    ['link', { rel: 'apple-touch-icon', href: '/stylus.png', sizes: '180x180' }],
  ],
  lastUpdated: true,
  // links without .html, as Cloudflare serves the pages
  cleanUrls: true,
  sitemap: {
    hostname: ogUrl,
  },
  locales: {
    root: { label: 'English', lang: 'en-US' },
    zh: { label: '中文', link: 'https://www.stylus-lang.cn' },
    zhangxinxu: { label: '中文(张鑫旭)', link: 'https://www.zhangxinxu.com/jq/stylus' },
  },
  markdown: {
    theme: {
      light: 'vitesse-light',
      dark: 'vitesse-dark',
    },
  },
  themeConfig: {
    logo: '/logo.svg',
    // the translations are other sites: link to their home page
    i18nRouting: false,

    editLink: {
      pattern: 'https://github.com/katabame/stylus/edit/main/docs/:path',
      text: 'Suggest changes to this page',
    },

    search: {
      provider: 'local',
    },

    socialLinks: [
      { icon: 'github', link: github },
    ],

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2010-PRESENT tj, iChenLei and stylus contributors',
    },

    nav: [
      { text: 'Playground', link: '/try' },
      { text: 'Features', link: '/docs/' },
      { text: 'API', link: '/docs/js' },
      { text: 'CLI', link: '/docs/executable' },
      {
        text: `v${version}`,
        items: [
          {
            text: 'Release Notes ',
            link: releases,
          },
          {
            text: 'Contributing ',
            link: contributing,
          },
        ],
      },
    ],

    sidebar: {
      '/': [
        {
          text: 'Features',
          items: [
            {
              text: 'Selectors',
              link: '/docs/selectors',
            },
            {
              text: 'Variables',
              link: '/docs/variables',
            },
            {
              text: 'Interpolation',
              link: '/docs/interpolation',
            },
            {
              text: 'Operators',
              link: '/docs/operators',
            },
            {
              text: 'Mixins',
              link: '/docs/mixins',
            },
            {
              text: 'Functions',
              link: '/docs/functions',
            },
            {
              text: 'Keyword Arguments',
              link: '/docs/kwargs',
            },
            {
              text: 'Built-in functions',
              link: '/docs/bifs',
            },
            {
              text: 'Rest params',
              link: '/docs/vargs',
            },
            {
              text: 'Comments',
              link: '/docs/comments',
            },
            {
              text: 'Conditionals',
              link: '/docs/conditionals',
            },
            {
              text: 'Hashes',
              link: '/docs/hashes',
            },
            {
              text: 'Iteration',
              link: '/docs/iteration',
            },
            {
              text: 'url()',
              link: 'docs/functions.url'
            },
            {
              text: 'css literal',
              link: 'docs/literal'
            },
            {
              text: 'css style syntax',
              link: 'docs/css-style'
            },
            {
              text: 'char escape',
              link: 'docs/escape'
            },
            {
              text: 'executable',
              link: 'docs/executable'
            },
            {
              text: 'connect middleware',
              link: 'docs/middleware'
            },
            {
              text: 'introspection api',
              link: 'docs/introspection'
            },
            {
              text: 'javascript api',
              link: 'docs/js'
            },
            {
              text: 'css3 extensions with nib',
              link: 'https://stylus.github.io/nib'
            }
          ],
        },
        {
          text: 'At Rules',
          items: [
            {
              text: '@import and @require',
              link: '/docs/import',
            },
            {
              text: '@media',
              link: '/docs/media',
            },
            {
              text: '@font-face',
              link: 'docs/font-face'
            },
            {
              text: '@keyframes',
              link: 'docs/keyframes'
            },
            {
              text: '@extend',
              link: 'docs/extend'
            },
            {
              text: '@block',
              link: 'docs/block'
            },
            {
              text: 'other @-rules',
              link: 'docs/atrules'
            }
          ],
        },
        {
          text: 'Debug',
          items: [
            {
              text: 'error-reporting',
              link: 'docs/error-reporting'
            },
            {
              text: 'sourcemaps',
              link: 'docs/sourcemaps'
            },
          ],
        },
        {
          text: 'CLI',
          items: [
            {
              text: 'cli reference',
              link: '/docs/executable',
            },
          ],
        },
        {
          text: 'IDE',
          items: [
            {
              text: 'gedit',
              link: '/docs/gedit',
            },
            {
              text: 'textmate',
              link: '/docs/textmate',
            },
          ],
        },
      ],
    },
  },
  pwa: {
    registerType: 'autoUpdate',
    // unknown pages show the 404 page, not the home page
    experimental: { includeAllowlist: true },
    // the icons are already in includeAssets
    includeManifestIcons: false,
    // include all static assets under public/
    includeAssets: fg.sync('**/*.{png,svg,ico,txt}', { cwd: fileURLToPath(new URL('../public', import.meta.url)) }),
    manifest: {
      id: '/',
      name: stylusName,
      short_name: stylusShortName,
      description: stylusDescription,
      theme_color: '#ffffff',
      icons: [
        {
          src: 'stylus.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          src: 'logo.svg',
          sizes: '165x165',
          type: 'image/svg',
          purpose: 'any maskable',
        },
      ],
    },
    generateSW: {
      navigateFallbackDenylist: [/^\/new$/],
      runtimeCaching: [
        {
          urlPattern: pwaFontsRegex,
          handler: 'CacheFirst',
          options: {
            cacheName: 'google-fonts-cache',
            expiration: {
              maxEntries: 10,
              maxAgeSeconds: 60 * 60 * 24 * 365, // <== 365 days
            },
            cacheableResponse: {
              statuses: [0, 200],
            },
          },
        },
        {
          urlPattern: pwaFontStylesRegex,
          handler: 'CacheFirst',
          options: {
            cacheName: 'gstatic-fonts-cache',
            expiration: {
              maxEntries: 10,
              maxAgeSeconds: 60 * 60 * 24 * 365, // <== 365 days
            },
            cacheableResponse: {
              statuses: [0, 200],
            },
          },
        },
      ],
    },
  },
}))
