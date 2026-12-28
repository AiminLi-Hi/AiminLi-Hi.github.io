const $ = selector => document.querySelector(selector)
const root = document.documentElement
const zh = root.lang === 'zh-CN'
const tr = (english, chinese) => zh ? chinese : english
if (zh) {
  document.querySelectorAll('[data-zh]').forEach(node => { node.textContent = node.dataset.zh })
  $('#lang').lang = 'en'
  $('#lang').textContent = 'EN'
  $('#cone').ariaLabel = '过去光锥与未来光锥在接收事件相交'
  $('#trace').ariaLabel = '因果年龄随接收端时间增加，在每次解码完成时下降'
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
  [0,'From Mars to the light cone','从火星到光锥'],
  [124,'A relative “now” and causal age','相对的“现在”与因果年龄'],
  [209,'The causal frontier and Doppler shift','因果前沿与多普勒频移'],
  [310,'Channel capacity and the information shell','信道容量与信息壳层'],
  [464,'Zero-wait updates','零等待更新'],
  [493,'The twins and a round trip','双生子与往返航程'],
  [635,'The freshness horizon','新鲜度视界'],
]
$('.player').classList.add('ready')
function startFilm(seconds) {
  $('.player').classList.remove('ready')
  if (seconds !== undefined) film.currentTime = seconds
  film.play().catch(error => {
    if (error.name === 'NotSupportedError') $('#video-error').hidden=false
  })
}
film.addEventListener('error', () => { $('#video-error').hidden=false })
$('video source').addEventListener('error', () => { $('#video-error').hidden=false })
$('#watch').onclick = () => startFilm()
$('.play-film').onclick = () => { startFilm(); film.focus({ preventScroll:true }) }
$('#chapters-btn').onclick = event => {
  $('#chapters').hidden = !$('#chapters').hidden
  event.currentTarget.setAttribute('aria-expanded', String(!$('#chapters').hidden))
}
for (const [seconds,en,cn] of chapters) {
  const button = document.createElement('button')
  const stamp = [Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':')
  const time = document.createElement('time')
  time.dateTime='PT'+seconds+'S'
  time.textContent=stamp
  button.append(time,tr(en,cn))
  button.onclick = () => {
    startFilm(seconds)
    if(film.getBoundingClientRect().top<0) $('#video').scrollIntoView({block:'start'})
  }
  $('#chapters').append(button)
}
film.ontimeupdate = () => {
  const idx=chapters.findLastIndex(([t])=>film.currentTime>=t)
  Array.from($('#chapters').children).forEach((button,i) => {
    button.setAttribute('aria-current',String(i===idx))
  })
}

// Eq. (6), with V_i = 0, 2, 4, … and D_i = V_i + 2 on the receiver's clock.
function slider(input, reading) {
  input.style.setProperty('--pos',100*(input.valueAsNumber-Number(input.min))/(Number(input.max)-Number(input.min))+'%')
  input.setAttribute('aria-valuetext',reading)
}
const clock = $('#clock')
const plot = $('#trace')
const X = t => 36+41.5*(t-2)
const Y = age => 184-40*age
function mark(tag,attrs,content) {
  const element = document.createElementNS('http://www.w3.org/2000/svg',tag)
  for (const [k,v] of Object.entries(attrs)) element.setAttribute(k,String(v))
  if (content!==undefined) element.textContent=content
  plot.append(element)
  return element
}
for (let v=0; v<=4; v++) {
  mark('line',{x1:X(2),x2:X(14),y1:Y(v),y2:Y(v),stroke:'var(--line)'})
  mark('text',{x:16,y:Y(v)+5,'text-anchor':'middle'},v)
}
for (let d=2; d<=14; d+=2) {
  mark('text',{x:X(d),y:211,'text-anchor':'middle'},d)
  if (d<14) {
    mark('path',{d:'M'+X(d)+' 184v-80l83 -80v160Z', fill:'var(--accent)', opacity:.075})
    mark('line',{x1:X(d),x2:X(d+2),y1:Y(2),y2:Y(4),stroke:'var(--accent)','stroke-width':3})
  }
  if (d>2) {
    mark('line',{x1:X(d),x2:X(d),y1:Y(4),y2:Y(2),stroke:'var(--accent)','stroke-width':1.5,'stroke-dasharray':'4 4'})
    mark('circle',{cx:X(d),cy:Y(4),r:4,fill:'var(--panel)',stroke:'var(--accent)','stroke-width':2})
  }
  mark('circle',{cx:X(d),cy:Y(2),r:4.7,fill:'var(--accent)'})
}
const cursor=mark('line',{y1:10,y2:184,stroke:'var(--amber)','stroke-width':1.8,'stroke-dasharray':'5 4'})
const sample=mark('circle',{r:7.4,fill:'var(--amber)',stroke:'var(--panel)','stroke-width':2.6})
function updateAge() {
  const t=clock.valueAsNumber
  const decoded=2*Math.floor(t/2)
  const first=decoded-2
  const age=t-first
  cursor.setAttribute('x1',X(t))
  cursor.setAttribute('x2',X(t))
  sample.setAttribute('cx',X(t))
  sample.setAttribute('cy',Y(age))
  $('#time').value=t.toFixed(1)+' s'
  slider(clock,$('#time').value)
  $('#age').innerHTML=t.toFixed(1)+' − '+first.toFixed(1)+' = <b>'+age.toFixed(1)+' s</b>'
  $('#explain').textContent=tr(
    'The freshest decoded update could first arrive at '+first+' s. It became usable at '+decoded+' s.',
    '最新一条已解码的消息最早可在第 '+first+' 秒到达，到第 '+decoded+' 秒才可用。')
}
function readPlot(event) {
  const box=plot.getBoundingClientRect()
  const x=(event.clientX-box.left)*560/box.width
  clock.value=String(2+(x-X(2))/(X(3)-X(2)))
  updateAge()
}
plot.onpointerdown=event=>{
  if (!event.isPrimary || event.button!==0) return
  plot.setPointerCapture(event.pointerId)
  readPlot(event)
}
plot.onpointermove=event=>{
  if (plot.hasPointerCapture(event.pointerId)) readPlot(event)
}
clock.oninput=updateAge
$('#before').onclick=()=>{clock.value=9.9; updateAge()}
$('#after').onclick=()=>{clock.value=10; updateAge()}
updateAge()

// Eqs. (5), (7), (11). Rates are normalized to the rate at rest.
// Equal legs on Bob's clock get equal weight, including for reciprocal rates.
const speed=$('#speed')
const snr=$('#snr')
function ratio(v) {
  return v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:v<.01?4:2})+'×'
}
function compare() {
  const beta=speed.valueAsNumber/100, db=snr.valueAsNumber
  const gamma=1/Math.sqrt(1-beta*beta)
  const s=10**(db/10)
  const rate=g=>g*Math.log1p(g*s)/Math.log1p(s)
  const outbound=rate(gamma*(1-beta)), inbound=rate(gamma*(1+beta)), orbit=rate(gamma)
  $('#beta').value=beta.toFixed(2)+'c'
  $('#db').value=(db>0?'+':'')+db+' dB'
  slider(speed,$('#beta').value)
  slider(snr,$('#db').value)
  $('#rate').textContent=ratio((outbound+inbound)/(2*orbit))
  $('#stale').textContent=ratio(orbit*(1/outbound+1/inbound)/2)
  document.querySelectorAll('.bar').forEach((bar,i)=>{
    const value=[outbound,inbound,orbit][i]
    bar.querySelector('i').style.width=100*value/inbound+'%'
    bar.querySelector('b').textContent=ratio(value)
  })
}
speed.oninput=snr.oninput=compare
$('#reset-routes').onclick=()=>{ speed.value=80; snr.value=-20; compare() }
$('#high').onclick=()=>{ snr.value=20; compare() }
compare()
