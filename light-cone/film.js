const $ = selector => document.querySelector(selector)
const root = document.documentElement
const zh = root.lang === 'zh-CN'
const tr = (english, chinese) => zh ? chinese : english
if (zh) {
  document.querySelectorAll('[data-zh]').forEach(node => { node.textContent = node.dataset.zh })
  $('#lang').lang = 'en'
  $('#lang').textContent = 'EN'
  $('#cone').ariaLabel = '过去光锥与未来光锥在接收事件相交'
  $('video').ariaLabel = '因果年龄讲解视频'
  $('.play-film').ariaLabel = '播放视频'
}
$('#lang').onclick = () => {
  const target = new URL(location.href)
  if (zh) target.searchParams.delete('lang')
  else target.searchParams.set('lang', 'zh')
  location.assign(target)
}
function nameTheme() {
  $('#theme').ariaLabel = root.dataset.theme === 'dark' ? tr('Use light mode', '切换为浅色') : tr('Use dark mode', '切换为深色')
}
nameTheme()
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem('aimin-homepage-theme', root.dataset.theme) } catch { /* Storage is optional. */ }
  nameTheme()
}

// Project a light cone onto an oblique space-time grid. Draw once, even on mobile.
function drawCone() {
  const ctx = $('#cone').getContext('2d')
  if (!ctx) return
  ctx.clearRect(0,0,1320,1200)
  ctx.save()
  ctx.scale(2, 2)
  ctx.translate(330, 300)
  const tau = 2 * Math.PI
  let seed = 3571
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function line(x1, y1, x2, y2, color, width = 1) {
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }
  function dot(x, y, r, color) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fillStyle = color
    ctx.fill()
  }
  function glow(x, y, size, color, opacity) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, size)
    for (const [stop, a] of [[0,1],[.15,.55],[.5,.12],[1,0]]) {
      g.addColorStop(stop, 'rgba(' + color + ',' + opacity*a + ')')
    }
    dot(x, y, size, g)
  }
  for (let i=0; i<1070; i++) {
    const x = random()*660-330, y = random()*600-300
    const fade = Math.min(1,(330-Math.abs(x))/50,(300-Math.abs(y))/50)
    const r = .22 + 1.15 * Math.pow(random(),5)
    dot(x,y,r,'rgba(184,229,255,'+fade*(.17+.61*random())+')')
    if (r>1.26) glow(x,y,8,'126,212,255',.32*fade)
  }
  ctx.save()
  ctx.rotate(.14)
  const plane = (x, y) => [x+y*.58, y*.27]
  for (let i=-10;i<=10;i++) {
    const k=i*24
    const ink = 'rgba(135,198,238,'+ (.14 - .011*Math.abs(i))+')'
    line(...plane(k,-180),...plane(k,180),ink,.85)
    line(...plane(-210,k),...plane(210,k),ink,.85)
  }
  line(-300,0,300,0,'#6596b8ad')
  line(-184,-86,184,86,'#6596b879')
  line(0,264,0,-276,'#a3cad9ad',1.15)
  line(-5,-267,0,-276,'#a3cad9')
  line(5,-267,0,-276,'#a3cad9')
  for(let j=-12;j<=12;j++) line(-3.2,j*21,3.2,j*21,'#b3ddf4a3')
  ctx.globalCompositeOperation = 'lighter'
  for (const dir of [-1,1]) {
    const rgb = dir<0 ? '65,228,221' : '67,154,252'
    const tint = alpha => 'rgba('+rgb+','+alpha+')'
    const end = dir*184
    glow(0,end,215,rgb,.095)
    const point = (angle, t) => [200*t*Math.cos(angle), t*(end+50*Math.sin(angle))]
    const rim = (t, start, finish, opacity, weight) => {
      ctx.beginPath()
      ctx.ellipse(0, end*t, 200*t, 50*t, 0, start, finish)
      ctx.strokeStyle = tint(opacity)
      ctx.lineWidth = weight
      ctx.stroke()
    }
    for (let k=1;k<=22;k++) {
      const t=k/22
      rim(t,Math.PI,tau,.16,.65)
      rim(t,0,Math.PI,.33,.83)
    }
    for (let i=0; i<118; i++) {
      const a=tau*i/118
      line(0,0,...point(a,1),tint(Math.sin(a)>0?.22:.115),.78)
    }
    // A finely sampled luminous surface, brighter along its silhouette.
    for (let i=0;i<15500;i++) {
      const angle=random()*tau, t=Math.sqrt(random())
      dot(...point(angle,t),.23+.58*random(),tint(.08+.46*random()))
    }
    for (let i=0;i<1200;i++) {
      dot(...point(random()*tau,1+random()*.02-.01),random()*.87,tint(.18+.5*random()))
    }
    for (const w of [9,4,1.4]) rim(1,0,tau,w>2?.065:.75,w)
    for (let i=0;i<4;i++) {
      const a=i*1.67+dir*.95
      const p=point(a,1)
      dot(...p,2.2,'#cdffff')
      glow(...p,16,rgb,.72)
    }
  }
  // A null ray on the past cone ending at the reception event.
  const angle=2.93, sx=200*Math.cos(angle), sy=184+50*Math.sin(angle)
  line(sx,sy,0,0,'#ffbe521f',9)
  line(sx,sy,0,0,'#ffca7b',1.9)
  for(const t of [1,.6667,.3333]) {
    glow(sx*t,sy*t,17,'255,178,70',.64)
    dot(sx*t,sy*t,t===1?4:2.3,'#ffdeb0')
  }
  glow(0,0,91,'62,193,255',.8)
  glow(0,0,27,'136,247,255',.97)
  dot(0,0,5.5,'white')
  ctx.restore()
  // Labels stay horizontal regardless of the tilt of the time axis.
  ctx.font='italic 18px Georgia,serif'
  ctx.fillStyle='#b1cadb'
  ctx.fillText('ct',52,-266)
  const compact = matchMedia('(max-width: 960px)').matches
  ctx.font='500 '+(compact?21:15)+'px "Helvetica Neue",Arial,sans-serif'
  for (const [x,y,x2,y2,text,color] of [
    [-80,-90,-123,-110,compact?tr('Future','未来光锥'):tr('Future light cone','未来光锥'),'#9cf6eb'],
    [95,129,157,157,compact?tr('Past','过去光锥'):tr('Past light cone','过去光锥'),'#9acaff'],
    [7,0,140,-27,tr('Reception','接收事件'),'#f2f9ff'],
    [-155,112,-184,87,compact?tr('Light','光信号'):tr('Light signal','光信号'),'#ffcf8b'],
  ]) {
    const sign = Math.sign(x2)
    line(x,y,x2-sign*17,y2,color+'96',.9)
    line(x2-sign*17,y2,x2,y2,color+'96',.9)
    ctx.fillStyle=color
    ctx.textAlign=sign<0?'right':'left'
    ctx.fillText(text,x2+sign*7,y2+5)
  }
  ctx.restore()
}
drawCone()
matchMedia('(max-width: 960px)').addEventListener('change',drawCone)

const film = $('video')
const chapters = [
  [0,'From Mars to the light cone','从火星通信到光锥'],
  [124,'Simultaneity and causal age','同时性与因果年龄'],
  [209,'The causal frontier and Doppler shift','因果前沿与多普勒频移'],
  [310,'Channel capacity and decoding time','信道容量与解码时间'],
  [464,'When is zero waiting optimal?','零等待更新何时最优？'],
  [493,'The twin paradox and freshness','双生子佯谬与信息新鲜度'],
  [635,'The freshness horizon','信息新鲜度视界'],
]
const player = $('.player')
const status = $('#status')
let current = -1
let buffering

function showStatus(message = '') {
  clearTimeout(buffering)
  status.textContent = message
}

function showWaiting() {
  if (film.paused || film.error) return
  clearTimeout(buffering)
  buffering = setTimeout(() => {
    status.textContent = tr('Loading video…', '视频加载中…')
  }, 450)
}

function showError() {
  player.classList.remove('ready')
  showStatus(tr('Playback unavailable. Try Google Drive.', '暂时无法播放，请使用 Google Drive。'))
}

function highlight(index) {
  if (index === current) return
  const buttons = $('#chapters').children
  buttons[current]?.removeAttribute('aria-current')
  buttons[index]?.setAttribute('aria-current', 'true')
  current = index
}

function startFilm(index) {
  player.classList.remove('ready')
  if (index !== undefined) {
    film.currentTime = chapters[index][0]
    highlight(index)
  }
  film.play().catch(error => {
    if (error.name === 'NotSupportedError') showError()
  })
}

for (const [index, [seconds,en,cn]] of chapters.entries()) {
  const button = document.createElement('button')
  button.type = 'button'
  const time = document.createElement('time')
  time.dateTime='PT'+seconds+'S'
  time.textContent=[Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':')
  const title = document.createElement('span')
  title.textContent = tr(en,cn)
  button.append(time,title)
  button.onclick = () => {
    startFilm(index)
    const rect = film.getBoundingClientRect()
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      $('#video').scrollIntoView({block:'start'})
    }
  }
  $('#chapters').append(button)
}

film.addEventListener('error',showError)
$('video source').addEventListener('error',showError)
film.addEventListener('waiting',showWaiting)
film.addEventListener('seeking',showWaiting)
film.addEventListener('playing',()=>showStatus())
film.addEventListener('pause',()=>{ if(!film.error) showStatus() })
film.addEventListener('timeupdate',()=>{
  if (film.paused && !film.currentTime) return
  let index = chapters.length-1
  while (index>0 && chapters[index][0]>film.currentTime) index--
  highlight(index)
})
film.addEventListener('ended',()=>highlight(-1))
$('#watch').onclick = () => startFilm()
for (const link of document.querySelectorAll('.chapter-link')) {
  const index = chapters.findIndex(([seconds]) => seconds === Number(link.dataset.start))
  if (index >= 0) link.onclick = () => startFilm(index)
}
$('.play-film').onclick = () => { startFilm(); film.focus({preventScroll:true}) }
if (film.error || film.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) showError()
else player.classList.add('ready')
