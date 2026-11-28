// Mockup helper only: light/dark switch and click feedback on the sample controls.
(function () {
  var root = document.documentElement
  var store = { get: function () { try { return localStorage.getItem('cm-mode') } catch (e) { return null } }, set: function (v) { try { localStorage.setItem('cm-mode', v) } catch (e) {} } }
  var asked = new URLSearchParams(location.search).get('mode')
  root.dataset.mode = asked || store.get() || 'light'
  window.cmToggle = function () {
    root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark'
    store.set(root.dataset.mode)
  }
  document.addEventListener('click', function (e) {
    var sw = e.target.closest('[role=switch]')
    if (sw) sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') !== 'true')
    var one = e.target.closest('.chips .chip, .seg button')
    if (one) for (var i = 0; i < one.parentElement.children.length; i++) one.parentElement.children[i].setAttribute('aria-pressed', one.parentElement.children[i] === one)
  })
})()
