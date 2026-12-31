'use strict';
const root=document.documentElement,btn=document.querySelector('[data-theme-toggle]');
let theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
try{theme=localStorage.getItem('mathsuper-static-theme')||theme}catch{}
function setTheme(value){root.dataset.theme=value;btn?.setAttribute('aria-pressed',String(value==='dark'))}
setTheme(theme);btn?.addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';setTheme(theme);try{localStorage.setItem('mathsuper-static-theme',theme)}catch{}});
const mesh=document.querySelector('[data-mesh]'),slider=document.querySelector('[data-rotation]'),out=document.querySelector('[data-angle]');
function point(u,v,angle){const r=1.52+v*Math.cos(u/2),x=r*Math.cos(u),y=r*Math.sin(u),z=v*Math.sin(u/2),a=angle*Math.PI/180,xx=x*Math.cos(a)+y*Math.sin(a),yy=-x*Math.sin(a)+y*Math.cos(a),tilt=.72,depth=yy*Math.sin(tilt)+z*Math.cos(tilt),vertical=yy*Math.cos(tilt)-z*Math.sin(tilt),scale=116*5/(5-depth);return{x:320+xx*scale,y:233-vertical*scale,z:depth}}
function draw(angle){if(!mesh)return;const steps=80,strips=8,lattice=Array.from({length:steps+1},(_,row)=>Array.from({length:strips+1},(_,col)=>point(row*2*Math.PI/steps,-.72+col*1.44/strips,angle)));const faces=Array.from({length:steps*strips},(_,i)=>{const row=Math.floor(i/strips),col=i%strips,u=row*2*Math.PI/steps,ps=[lattice[row][col],lattice[row+1][col],lattice[row+1][col+1],lattice[row][col+1]],a={x:ps[1].x-ps[0].x,y:ps[1].y-ps[0].y,z:(ps[1].z-ps[0].z)*116},b={x:ps[3].x-ps[0].x,y:ps[3].y-ps[0].y,z:(ps[3].z-ps[0].z)*116},nx=a.y*b.z-a.z*b.y,ny=a.z*b.x-a.x*b.z,nz=a.x*b.y-a.y*b.x,length=Math.hypot(nx,ny,nz)||1,diffuse=Math.abs((-.37*nx-.55*ny+.75*nz)/length),blend=(1+Math.cos(u-.65))/2;return{path:ps.map(p=>p.x.toFixed(2)+','+p.y.toFixed(2)).join(' '),depth:ps.reduce((sum,p)=>sum+p.z,0)/4,hue:258+72*blend,light:35+29*diffuse+5*blend}}).sort((a,b)=>a.depth-b.depth);mesh.innerHTML=faces.map(f=>'<polygon points="'+f.path+'" fill="hsl('+f.hue.toFixed(0)+' 87% '+f.light.toFixed(0)+'%)" stroke="#f3e8ff" stroke-opacity=".42" stroke-width=".48"/>').join('');out.textContent=angle+'°'}
if(slider){draw(Number(slider.value));slider.addEventListener('input',()=>draw(Number(slider.value)))}

// Local pilot code only; the GA vendor script is blocked until explicit gates and opt-in.
/* MI-003: disabled public-only QA/marketing pilot; keep both gates off until approved. */
(() => {
  'use strict';
  const config = Object.freeze({ enabled: false, reviewed: false, measurementId: '' });
  const key = 'mathsuper-static-marketing-v1';
  const pages = new Set(['/ar', '/ar/about', '/ar/contact', '/ar/stages', '/en', '/en/about', '/en/contact', '/en/stages']);
  const path = location.pathname.replace(/\/$/, '');
  const publicPage = pages.has(path);
  const preferencePage = /^\/(ar|en)\/privacy$/.test(path);
  if (!config.enabled || !config.reviewed || !/^G-[A-Z0-9]+$/.test(config.measurementId) ||
      location.protocol !== 'https:' || !['mathsuper.com', 'www.mathsuper.com'].includes(location.hostname) ||
      (!publicPage && !preferencePage)) return;

  const ar = document.documentElement.lang === 'ar';
  const privacySignal = () => navigator.globalPrivacyControl === true || ['1', 'yes'].includes(navigator.doNotTrack);
  const safeReferrer = () => {
    try { return !document.referrer || (!new URL(document.referrer).search && !new URL(document.referrer).hash); }
    catch { return false; }
  };
  let choice = 'unset';
  try { choice = sessionStorage.getItem(key) || 'unset'; } catch { return; }
  let loaded = false;
  const disabledKey = 'ga-disable-' + config.measurementId;
  window[disabledKey] = true;

  function start() {
    if (loaded || choice !== 'adult-opt-in' || privacySignal() || !publicPage ||
        location.search || location.hash || !safeReferrer() || window.gtag || window.dataLayer) return;
    loaded = true;
    window[disabledKey] = false;
    window.dataLayer = [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    const denied = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' };
    gtag('consent', 'default', denied);
    gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
    gtag('js', new Date());
    const locationOnly = location.origin + path;
    gtag('config', config.measurementId, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: 'none', cookie_prefix: 'ms_public', cookie_expires: 0,
      page_location: locationOnly, page_referrer: '',
    });
    gtag('event', 'page_view', { page_location: locationOnly, page_referrer: '' });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(config.measurementId);
    document.head.append(script);
  }

  const footer = document.querySelector('.footer .wrap');
  if (!footer) return;
  const section = document.createElement('section');
  section.className = 'marketing-privacy';
  section.setAttribute('aria-label', ar ? 'خيارات قياس الزيارات' : 'Audience measurement preferences');
  const message = document.createElement('p');
  const controls = document.createElement('div');
  const agree = document.createElement('button');
  agree.type = 'button';
  agree.textContent = ar ? 'عمري 18+ وأوافق' : 'I am 18+ and agree';
  const decline = document.createElement('button');
  decline.type = 'button';
  decline.textContent = ar ? 'إيقاف القياس' : 'Keep measurement off';
  controls.append(agree, decline);
  section.append(message, controls);
  footer.append(section);
  function render() {
    const allowed = choice === 'adult-opt-in' && !privacySignal();
    message.textContent = allowed
      ? (ar ? 'سمحت بقياس زيارات الصفحات العامة في هذه الجلسة. يمكنك إيقافه.' : 'You allowed public-page measurement for this session. You can turn it off.')
      : (ar ? 'قياس اختياري عبر Google Analytics للصفحات العامة فقط. لا توافق إن كان عمرك أقل من 18 سنة. الرفض لا يؤثر على الخدمة.' : 'Optional Google Analytics measurement of public pages only. Do not opt in if you are under 18. Declining does not affect the service.');
    agree.hidden = allowed || privacySignal();
  }
  agree.addEventListener('click', () => {
    if (privacySignal()) return;
    try { sessionStorage.setItem(key, 'adult-opt-in'); } catch { return; }
    choice = 'adult-opt-in';
    render();
    start();
  });
  decline.addEventListener('click', () => {
    choice = 'denied';
    window[disabledKey] = true;
    try { sessionStorage.setItem(key, 'denied'); } catch { /* remain disabled in this document */ }
    // Delete host-only pilot cookies if present. Do not touch authentication or theme cookies.
    for (const pair of document.cookie.split(';')) {
      const name = pair.split('=')[0].trim();
      if (/^ms_public_ga(?:_[A-Z0-9]+)?$/.test(name)) document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
    }
    render();
    if (loaded) location.reload();
  });
  render();
  start();
})();
