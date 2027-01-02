export function observeIndicator(report) {
  const prefix = 'data:image/svg+xml,'
  let previous
  function marked(href) {
    if (!href.startsWith(prefix) || href.length > 2048) return false
    try {
      const svg = decodeURIComponent(href.slice(prefix.length))
      return (svg.includes('viewBox="0 0 16 16"') && svg.includes('fill="#C6613F"') &&
          svg.includes('transform="translate(-.5 -.5)"')) ||
        (svg.includes('viewBox=".3 .2 16 16"') && svg.includes('stroke="#d97757"') &&
          svg.includes('stroke-width="4.4"') && svg.includes('stroke-width="2.3"'))
    } catch {
      return false
    }
  }
  function sample() {
    const icons = [...document.head.querySelectorAll('link[rel~="icon" i][href]')]
    const icon = icons[0]?.getAttribute('href')
    const match = !!icon && marked(icon) && icons.every(link => link.getAttribute('href') === icon)
    const host = [...document.querySelectorAll('body > div:empty, html > div:empty')]
      .some(el => !el.attributes.length && getComputedStyle(el).display === 'contents')
    const state = match && host ? 'indicator-visible' : host || match ? 'inconclusive' : 'no-signal'
    if (state !== previous) {
      previous = state
      report(state)
    }
  }
  const observer = new MutationObserver(sample)
  observer.observe(document.head, {childList:true, subtree:true, attributes:true, attributeFilter:['href','rel']})
  observer.observe(document.body, {childList:true})
  observer.observe(document.documentElement, {childList:true})
  window.addEventListener('pageshow', sample)
  sample()
  return () => {
    observer.disconnect()
    window.removeEventListener('pageshow', sample)
  }
}

const notice = document.querySelector('link[rel="terms-of-service"]')?.getAttribute('href')
if (notice && notice.startsWith('/') && !notice.startsWith('//') && location.pathname !== notice) {
  const channel = typeof BroadcastChannel === 'function'
    ? new BroadcastChannel('aneot-access-notice')
    : null
  let leaving = false

  function showNotice(notifyPeers) {
    if (leaving) return
    leaving = true
    document.body.replaceChildren()
    if (notifyPeers) channel?.postMessage('show-notice')
    channel?.close()
    location.replace(notice)
  }

  channel?.addEventListener('message', event => {
    if (event.data === 'show-notice') showNotice(false)
  })
  observeIndicator(state => {
    if (state === 'indicator-visible') showNotice(true)
  })
}
