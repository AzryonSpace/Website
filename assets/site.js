(() => {
  const header = document.querySelector('.site-header');
  const button = header.querySelector('.menu-button');
  const nav = header.querySelector('.nav-links');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const compact = matchMedia('(max-width: 840px), (hover: none) and (pointer: coarse)');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    if (!open) nav.scrollTop = 0;
  }
  function closeMenu() {
    if (nav.classList.contains('is-open')) setMenu(false);
  }
  button.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      closeMenu();
      button.focus({ preventScroll: true });
    }
  });
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) closeMenu();
  });
  compact.addEventListener('change', closeMenu);

  let active = -1;
  function updateSection() {
    const limit = header.offsetHeight + window.innerHeight * .18;
    const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const next = bottom ? links.length - 1 : sections.findLastIndex(section => section.getBoundingClientRect().top <= limit);
    if (next === active) return;
    links[active]?.removeAttribute('aria-current');
    links[next]?.setAttribute('aria-current', 'location');
    active = next;
  }
  let previous = window.scrollY;
  let pending = false;
  function updateScroll() {
    pending = false;
    const current = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - innerHeight));
    if (current <= 8 || current < previous) {
      header.classList.remove('is-hidden');
    } else if (current > previous) {
      header.classList.add('is-hidden');
      closeMenu();
    }
    previous = current;
    updateSection();
  }
  window.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateScroll);
  }, { passive: true });
  window.addEventListener('resize', updateSection);
  window.addEventListener('pageshow', () => {
    closeMenu();
    previous = window.scrollY;
    header.classList.remove('is-hidden');
    updateSection();
  });
  updateSection();
  document.getElementById('year').textContent = new Date().getFullYear();
})();

(() => {
  const sky = document.querySelector('#sky');
  const ctx = sky.getContext('2d');
  const toggle = document.querySelector('.motion');
  const planet = document.querySelector('.planet');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!ctx) return;
  let reduced = reduce.matches, stopped = false, visible = true, elapsed = 0, last = 0, frame = 0;
  let stars, width, height, planetTop, planetHeight;
  function reset(){
    const ratio = Math.min(2, devicePixelRatio || 1);
    width = sky.clientWidth;
    height = sky.clientHeight;
    planetTop = planet.offsetTop;
    planetHeight = planet.offsetHeight;
    sky.width = width * ratio;
    sky.height = height * ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    let seed=15971;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    stars = Array.from({length: Math.max(240, Math.round(width*height/1580))},()=>({
      u:rand(),v:rand(),phase:rand()*6.28,r: .32+rand()**4*.78
    }));
    draw();
  }
  function draw(){
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#daeaff';
    const aspect = width/planetHeight;
    const boxX = aspect < 1.777 ? 1.777/aspect : 1;
    const boxY = aspect > 1.777 ? aspect/1.777 : 1;
    const offset = width>760 ? .51 : width>height ? .42 : .73;
    for (const s of stars){
      const u=(s.u+elapsed*.00022)%1;
      const x=(u+(boxX-1)*offset)/boxX;
      const y=((s.v*height-planetTop)/planetHeight+(boxY-1)*.35)/boxY;
      const margin=1.34-1.78*x+.56*x*x-y;
      if (margin<=0) continue;
      ctx.globalAlpha = Math.min(1, margin*7)*Math.min(.87,s.r*.58)*(.81+.19*Math.sin(s.phase+elapsed*.38));
      ctx.beginPath();
      ctx.arc(u*width,s.v*height,s.r,0,Math.PI*2);
      ctx.fill();
    }
  }
  function step(time){
    if(!last)last=time;
    if(time-last>65){
      elapsed+=Math.min(.25,(time-last)/1000);last=time;draw();
    }
    frame=requestAnimationFrame(step);
  }
  function update(){
    cancelAnimationFrame(frame);
    last=0;
    toggle.hidden=reduced;
    toggle.classList.toggle('paused',stopped);
    toggle.setAttribute('aria-label',stopped?'Resume star motion':'Pause star motion');
    if(!reduced&&!stopped&&visible&&!document.hidden)frame=requestAnimationFrame(step);
  }
  toggle.addEventListener('click',()=>{stopped=!stopped;update()});
  reduce.addEventListener('change',e=>{reduced=e.matches;update()});
  document.addEventListener('visibilitychange',update);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(sky);
  new ResizeObserver(reset).observe(sky);
  reset();update();
})();
