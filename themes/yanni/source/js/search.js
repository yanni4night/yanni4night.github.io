;(function () {
  var popup = document.querySelector('.search-popup')
  var input = document.querySelector('.search-input')
  var results = document.querySelector('.search-results')
  if (!popup || !input || !results) return
  var data = null

  function open() {
    popup.hidden = false
    document.body.classList.add('search-open')
    if (!data) {
      fetch('/search.json')
        .then(function (r) {
          return r.json()
        })
        .then(function (d) {
          data = d
        })
    }
    input.focus()
  }
  function close() {
    popup.hidden = true
    document.body.classList.remove('search-open')
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-search-open]')) open()
    if (e.target.closest('[data-search-close]')) close()
  })
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close()
  })

  function esc(s) {
    return String(s).replace(/[&<>]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]
    })
  }

  function render(q) {
    q = q.trim().toLowerCase()
    if (!data) {
      results.innerHTML = ''
      return
    }
    var hits = q
      ? data
          .filter(function (it) {
            return (it.title + ' ' + it.content).toLowerCase().indexOf(q) !== -1
          })
          .slice(0, 20)
      : []
    if (!hits.length) {
      results.innerHTML = q ? '<p class="search-empty">没有匹配的结果</p>' : ''
      return
    }
    results.innerHTML = hits
      .map(function (it) {
        var title = esc(it.title)
        if (q)
          title = title.replace(
            new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
            '<mark>$&</mark>',
          )
        return (
          '<a class="search-result" href="' +
          it.url +
          '"><span class="sr-title">' +
          title +
          '</span></a>'
        )
      })
      .join('')
  }

  input.addEventListener('input', function () {
    render(input.value)
  })
})()
