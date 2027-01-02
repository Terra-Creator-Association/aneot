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
if (notice && location.hostname.endsWith('.aneot.pages.dev') && location.pathname !== notice) {
  const badge = document.createElement('output')
  badge.id = 'alpha-status'
  badge.style.cssText = 'position:fixed;bottom:14px;left:14px;z-index:2147483646;padding:7px 12px;font:13px/1.6 system-ui;background:rgb(17,43,53);color:white;border-radius:8px;pointer-events:none'
  document.body.append(badge)
  observeIndicator(state => {
    badge.dataset.state = state
    if (state === 'indicator-visible') {
      location.replace(notice)
      return
    }
    badge.textContent = state === 'inconclusive' ? 'Alpha · 信号不足' : 'Alpha · 未见信号'
    badge.style.background = state === 'inconclusive' ? 'rgb(128,64,13)' : 'rgb(17,43,53)'
  })
}
