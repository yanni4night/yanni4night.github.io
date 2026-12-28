;(function () {
  var main = document.querySelector('.main')
  if (!main || !('pushState' in history)) return

  function loadDisqus(url, id) {
    var thread = document.querySelector('#disqus_thread')
    if (!thread) return
    window.disqus_config = function () {
      this.page.url = url
      this.page.identifier = id
    }
    if (window.DISQUS) {
      window.DISQUS.reset({ reload: true, config: this.page })
    } else {
      var d = document,
        s = d.createElement('script')
      s.src = 'https://yanni4night.disqus.com/embed.js'
      s.async = true
      ;(d.head || d.body).appendChild(s)
    }
  }

  function pageview(url) {
    if (window.gtag) window.gtag('event', 'page_view', { page_location: url })
    if (window._hmt) window._hmt.push(['_trackPageview', url])
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    var a = e.target.closest ? e.target.closest('a') : null
    if (!a) return
    if (a.target || a.hasAttribute('download') || a.hasAttribute('data-no-pjax')) return
    if (a.host !== location.host) return
    var url = a.href
    if (url.indexOf('#') !== -1) return
    e.preventDefault()
    fetch(url, { headers: { 'X-Requested-With': 'XMLHttpRequest' } })
      .then(function (r) {
        if (!r.ok) throw new Error('bad status')
        return r.text()
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html')
        var newMain = doc.querySelector('.main')
        if (!newMain) {
          location.href = url
          return
        }
        document.title = doc.title
        main.innerHTML = newMain.innerHTML
        history.pushState({}, '', url)
        window.scrollTo(0, 0)
        if (window.__yanniReinit) window.__yanniReinit()
        if (document.querySelector('#disqus_thread')) loadDisqus(url, url)
        pageview(url)
      })
      .catch(function () {
        location.href = url
      })
  })

  window.addEventListener('popstate', function () {
    location.reload()
  })
})()
