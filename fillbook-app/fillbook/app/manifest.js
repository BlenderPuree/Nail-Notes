export default function manifest() {
  return {
    name: 'Fillbook', short_name: 'Fillbook', start_url: '/', display: 'standalone',
    background_color: '#f1f6fa', theme_color: '#b8112e',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
  };
}
