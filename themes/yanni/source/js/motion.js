;(function () {
  function parallax() {
    var hero = document.querySelector('[data-parallax]')
    var img = hero ? hero.querySelector('.hero-img') : null
    if (!hero || !img) return

    var mraf = null
    window.addEventListener(
      'mousemove',
      function (e) {
        if (mraf) return
        mraf = requestAnimationFrame(function () {
          var r = hero.getBoundingClientRect()
          var dx = (e.clientX - (r.left + r.width / 2)) / r.width
          var dy = (e.clientY - (r.top + r.height / 2)) / r.height
          img.style.setProperty('--mx', dx * 10 + 'px')
          img.style.setProperty('--my', dy * 10 + 'px')
          mraf = null
        })
      },
      { passive: true },
    )

    var ticking = false
    function onScroll() {
      if (ticking) return
      ticking = true
      requestAnimationFrame(function () {
        var r = hero.getBoundingClientRect()
        if (r.bottom > 0 && r.top < window.innerHeight) {
          img.style.setProperty('--sy', -r.top * 0.3 + 'px')
          var overlay = hero.querySelector('.hero-overlay')
          if (overlay) {
            var t = Math.max(0, Math.min(1, 1 + r.top / (r.height || 1)))
            overlay.style.opacity = String(t)
          }
        }
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
  }

  window.__yanniParallax = parallax
  window.__yanniReinit = parallax
  window.__yanniReinit()
})()
