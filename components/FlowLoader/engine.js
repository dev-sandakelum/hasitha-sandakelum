export function mountFlow(flow, activeMs, pauseMs) {
  const ring = flow.querySelector("[data-orbit]");
  const subtitle = flow.querySelector("[data-subtitle]");
  const portrait = flow.querySelector("[data-portrait]");
  const waves = flow.querySelector("[data-waves]");
  const light = flow.querySelector("[data-light]");
  const introMs = 2000, loopMs = 16000, outroMs = 1000;
  const TAU = 2 * Math.PI;
  const { sin, cos, exp, max, min, abs } = Math;
  const water = waves.getContext('2d');
  const glow = light.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => min(1, max(0, n));
  const bell = n => abs(n) < 3.5 ? exp(-n*n) : 0;
  const smooth = n => { n = clamp(n); return n*n*(3-2*n); };
  let w, h, scale, centerY, radius;
  // Contact points on the ring, measured in turns from the bottom.
  const contact = .15;

  function glint(ctx, x, y, size, strength) {
    if (strength <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(strength);
    const g = ctx.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,'#f2faff');
    g.addColorStop(.075,'#b5d4ffdf');
    g.addColorStop(.21,'#697eff78');
    g.addColorStop(.52,'#4a38ff2c');
    g.addColorStop(1,'#301aff00');
    ctx.fillStyle = g;
    ctx.fillRect(x-size,y-size,size*2,size*2);
    ctx.restore();
  }

  // Two edges of one long wave. The columns are x, height and slope of
  // the first edge, then height and slope of the second edge.
  const knots = [
    [0,    .669, -1.26, .861, -1.42],
    [.255, .506,  0,    .564, -.432],
    [.345, .519,  .295, .546,  0],
    [.545, .615,  0,    .614,  0],
    [.75,  .443, -1.36, .475, -1.12],
    [1,    .226, -.23,  .266, -.32]
  ];
  function curve(x, i, k) {
    const a = knots[i], b = knots[i+1], span = b[0] - a[0];
    const u = (x - a[0]) / span, v = 1 - u;
    return a[k]*v*v*(1+2*u) + b[k]*u*u*(1+2*v)
      + span*u*v*(a[k+1]*v - b[k+1]*u);
  }

  function ribbon(t, p, r) {
    const a = new Path2D(), b = new Path2D(), fold = new Path2D();
    const steps = Math.ceil(w/6) + 32;
    const back = [], edge = [];
    const amplitude = min(h, w*.84);
    const mid = centerY*h;
    const join = r*sin(TAU*contact);
    const release = smooth((p-.4)/.53);
    const travel = smooth((p+.035)/.43);
    const reach = (w/2-join)*travel + join*smooth((p-.395)/.25);
    for (let j = 0, i = 0; j <= steps; j++) {
      const u = j/steps, x = u*w;
      while (u > knots[i+1][0]) i++;
      const phase = TAU*u - t + Math.PI;
      const freedom = 1 - .78*bell((u-.515)/.138);
      const lift = freedom*(.032*sin(phase + 1.67*u - 1.25) + .014*sin(5*u - 2*t + 1.9));
      const roll = .017*sin(6*u - .84 - 2*t) + .01*cos(4*u+t);
      // The wave tips touch the two arcs before settling behind the photo.
      const link = (1-release)*bell((abs(x-w/2)-join)/(w*.17));
      const target = r*cos(TAU*contact);
      const y1 = mid + amplitude*(curve(u,i,1)-.45 + lift + freedom*roll*.38)*(1-link) + target*link;
      const y2 = mid + amplitude*(curve(u,i,3)-.45 + lift - freedom*roll)*(1-link) + target*link;
      const y3 = y1 + (y2-y1)*(.65 + .24*sin(7*u-t))
        + amplitude * (.016*sin(8*u - t + .9) - .008)*freedom;
      a.lineTo(x,y1);
      b.lineTo(x,y2);
      fold.lineTo(x,y3);
      back.push(y2);
      edge.push(y1);
    }
    const sheet = new Path2D(a), silk = new Path2D(fold);
    for (let j = steps; j >= 0; j--) {
      sheet.lineTo(j/steps*w,back[j]);
      silk.lineTo(j/steps*w,edge[j]);
    }
    sheet.closePath();
    silk.closePath();

    const c = water;
    c.clearRect(0,0,w,h);
    c.lineCap = 'round';
    c.globalCompositeOperation = 'lighter';
    function gradient(stops) {
      const g = c.createLinearGradient(0,0,w,0);
      for (const [p,color] of stops) g.addColorStop(p,color);
      return g;
    }
    c.fillStyle = gradient([[0,'#23269510'],[.22,'#5025cc19'],[.43,'#2527b90c'],
      [.55,'#0e1d6a04'],[.77,'#2529ad13'],[.92,'#5821de13'],[1,'#201ba106']]);
    c.fill(sheet);
    c.fillStyle = gradient([[0,'#2011d107'],[.28,'#6034eb08'],[.5,'#220a9800'],
      [.76,'#4730f813'],[.98,'#1b0b8902']]);
    c.fill(silk);

    const ridge = gradient([[0,'#352af50d'],[.16,'#5431f2a8'],[.275,'#5f22ff91'],
      [.43,'#1c12a113'],[.545,'#09148f04'],[.68,'#133ee873'],[.76,'#3868fff0'],
      [.865,'#3629ee25'],[1,'#2236e207']]);
    const hem = gradient([[0,'#2418af00'],[.09,'#4a1fdf26'],[.225,'#8520ffef'],
      [.34,'#4815e77c'],[.45,'#2113ba13'],[.585,'#142edf0c'],[.72,'#3022bd0c'],
      [.83,'#3626ee41'],[.91,'#642affd6'],[1,'#244ef142']]);
    function stroke(path, paint, width, opacity) {
      c.strokeStyle = paint;
      c.lineWidth = width * scale;
      c.globalAlpha = opacity;
      c.stroke(path);
    }
    function illuminate(path, paint) {
      for (const [width, alpha] of [[50,.007],[31,.013],[20,.023],[12,.026],[7,.035],[4,.048],[2.3,.094],[1.05,.86]])
        stroke(path, paint, width, alpha);
    }
    illuminate(a, ridge);
    illuminate(b, hem);
    stroke(fold, ridge, .8, .095);

    // Local glints travel along the glass, fading before they wrap.
    for (let j = 0; j < 2; j++) {
      const p = (2*t/TAU + .21 + j*.5) % 1;
      const x = (p*1.4-.2)*w;
      const shine = c.createLinearGradient(x-.165*w,0,x+.165*w,0);
      shine.addColorStop(0,'#5943f900');
      shine.addColorStop(.5, j ? '#7734fdab' : '#416cffc2');
      shine.addColorStop(1,'#5943f900');
      const path = j ? b : a;
      const amount = 1-.94*bell((x/w-.51)/.14);
      stroke(path, shine, 14, amount*.045);
      stroke(path, shine, 3, amount*.09);
      stroke(path, shine, 1, amount*.69);
    }
    c.globalAlpha = 1;
    if (p < .645) {
      // Feather the moving ends so the strands meet without a hard cut.
      const mask = c.createLinearGradient(0,0,w,0);
      const front = reach/w + .042*smooth((p-.395)/.25);
      for (let i=0; i<=80; i++) {
        const u = i/80;
        const alpha = smooth((front - min(u,1-u) + .039)/.078);
        mask.addColorStop(u, 'rgba(0,0,0,' + alpha + ')');
      }
      const power = smooth(p/.065)*(1-smooth((p-.315)/.11));
      const lights = [];
      for (const x of [reach, w-reach]) {
        const k = clamp(x/w)*steps;
        const i = min(steps-1,Math.floor(k));
        const y = edge[i]+(edge[i+1]-edge[i])*(k-i);
        const beam = c.createLinearGradient(x-w*.095,0,x+w*.095,0);
        beam.addColorStop(0,'#5c5aff00');
        beam.addColorStop(.5,'#a5daff');
        beam.addColorStop(1,'#5c5aff00');
        stroke(a,beam,5,power*.16);
        stroke(a,beam,1.35,power);
        lights.push([x,y]);
      }
      c.globalAlpha = 1;
      c.save();
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = mask;
      c.fillRect(0,0,w,h);
      c.restore();
      for (const [x,y] of lights) glint(c,x,y,26*scale,power);
    }
  }

  // Optical layers are calculated once in polar coordinates. The moving
  // parts are independent of the photo and never distort its silhouette.
  const layers = [];
  // Cache angular distance from the nearer wave tip. This keeps the
  // sweep and its highlights aligned in every canvas implementation.
  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d');
  const shades = new Uint8Array(1024);
  let distances, maskPixels;
  function buildLight() {
    const size = light.width, R = size/3.8, half = size/2;
    maskCanvas.width = maskCanvas.height = size;
    maskPixels = maskCtx.createImageData(size,size);
    distances = new Uint16Array(size*size);
    const maps = [];
    for (let i = 0; i < 5; i++) {
      const surface = document.createElement('canvas');
      surface.width = surface.height = size;
      const context = surface.getContext('2d');
      layers.push(surface);
      maps.push(context.createImageData(size,size));
    }
    const [base, blue, violet, trace, gloss] = maps.map(m => m.data);
    function put(dst, i, r, g, b) {
      // Represent emitted light with premultiplied alpha, including its soft edge.
      const peak = min(255, Math.ceil(max(r,g,b)));
      if (peak <= 0) return;
      dst[i]   = r*255/peak;
      dst[i+1] = g*255/peak;
      dst[i+2] = b*255/peak;
      dst[i+3] = peak;
    }

    // A folded band of light, focusing along its outer edge. Each fibre
    // follows the same arc but converges at a slightly different angle.
    function plume(dst, i, radius, angle, length, height, pitch, tint, power) {
      if (angle > Math.PI) angle -= TAU;
      if (angle < -Math.PI) angle += TAU;
      const s = angle/length;
      if (abs(s) >= 1) return;
      const shape = 1-s*s;
      const bend = height * shape*(.72+.28*shape);
      const crest = 1.005 + bend*(1+pitch*s);
      const d = radius - crest;
      if (d > .27 || d < -.46) return;
      const focus = bell((s-.21)*4.8);
      const thick = .119 + .048*cos(5*s+.7);
      const veil = bell((d+.081)/thick) * (.26 + .74*smooth(.56-d*80));
      const thread = 268*(d+.033*sin(5*s)) + 302*d*d;
      const trail = bell((d+.081)/.074) * (.51+.3*cos(thread)+.19*sin(1.78*thread+7*s));
      const strand = bell(d/.009) + .7*bell((d+.015-.02*s)/.014);
      const soft = bell(d/.05) + .55*bell(d/.122);
      const fold = bell((d+.060-.125*s+.032*sin(4*s))/.020);
      const line = bell((d-.016+.061*s)/.006);
      const flare = bell((s-.26)*7.7)*bell((d-.003)/.024);
      const core = shape*shape*power;
      const glow = core*((.10+.47*focus)*soft + .66*veil + .32*trail + .35*fold);
      const shine = core*((.09+.94*focus)*strand + .25*line + .18*fold);
      const white = core*(focus*bell(d/.026) + .9*flare);
      put(dst, i, glow*tint[0] + shine*tint[2] + white*52,
                  glow*tint[1] + shine*tint[3] + white*60,
                  glow*112 + shine*126 + white*65);
    }
    const ice = [6,23,82,111], iris = [28,12,116,78];
    const deep = [2,11,15,29], lilac = [14,13,30,36];
    for (let y=0, i=0; y<size; y++) {
      const v = (y+.5-half)/R;
      for (let x=0; x<size; x++, i+=4) {
        const u = (x+.5-half)/R;
        const r = Math.sqrt(u*u+v*v);
        if (r < .90 || r > 1.9) continue;
        const a = Math.atan2(v,u);
        distances[i/4] = Math.round(2048*abs(Math.acos(v/r)/TAU - contact));
        if (r < .96) continue;
        const l = max(0, -u/r), p = max(0, u/r);
        const band = .078 + .012*cos(2*a+.69) + .006*sin(3*a);
        const d = r-1-band;
        const f = (r-1)/band;
        const film = 1-smooth((d+.011)/.025);
        const haze = exp(-max(0,d)*3.65)*(1-smooth((r-1.44)/.45));
        const outer = exp(-max(0,d)*9);
        const lip = exp(-max(0,d)*28);
        const reflection = bell((f-.91)/.24) + .93*bell((f-.045)/.17);
        const red = (51+39*l+119*p+18*sin(a))*film + 56*reflection
          + (9+20*p)*outer + 9*p*lip;
        const green = (75+61*l+39*p-7*sin(a))*film + 54*reflection
          + (6+13*l)*outer + (8+16*l)*lip;
        const blueChannel = 77*haze + 71*outer + 59*lip + 52*film;
        put(base,i,red,green,blueChannel);
        if (r > 1.69) continue;
        // Moving reflections on the polished inner lip.
        if (r < 1.2) {
          const glint = bell((r-1.041)/.057);
          const caustic = .5 + .5*cos(3*a-.68);
          const spec = glint * (14+81*caustic**12);
          put(gloss,i,spec*.88,spec,spec*.56);
        }
        plume(blue,i,r,a+1.30,1.59,.352,-.74,ice,1.12);
        plume(blue,i,r,a-1.90,1.49,.242,.86,deep,.56);
        plume(violet,i,r,a-.73,1.72,.227,1.11,iris,1.35);
        plume(violet,i,r,a+2.39,1.36,.103,-1.0,ice,.77);
        plume(trace,i,r,a+.20,1.49,.412,.46,lilac,.32);
        plume(trace,i,r,a-3.03,1.6,.275,-.86,deep,.64);
      }
    }
    maps.forEach((data,i) => layers[i].getContext('2d').putImageData(data,0,0));
  }

  function orbit(t, p) {
    const side = light.width;
    glow.clearRect(0,0,side,side);
    glow.save();
    glow.translate(side/2,side/2);
    glow.globalCompositeOperation = 'lighter';
    function draw(index, angle, size, intensity) {
      glow.save();
      glow.rotate(angle);
      glow.scale(size,size);
      glow.globalAlpha = intensity;
      glow.drawImage(layers[index],-side/2,-side/2);
      glow.restore();
    }
    draw(0,0,1,1);
    draw(4,3*t+.23*sin(2*t),1,.91);
    draw(1,2*t+.16*sin(3*t),1+.035*sin(3*t),.92+.08*cos(5*t));
    draw(2,2*t-.33*sin(2*t),1+.026*sin(4*t+.4),.91+.09*cos(3*t));
    draw(3,-t+.14*sin(3*t),1+.028*sin(5*t),.9+.1*sin(3*t));
    if (p < .87) {
      // Two arcs grow around the portrait. The same mask retracts on exit.
      const sweep = smooth((p-.32)/.55)*.417;
      for (let i=0; i<shades.length; i++) {
        shades[i] = Math.round(255*smooth((sweep-i/2048)/.064));
      }
      const pixels = maskPixels.data;
      for (let i=0; i<distances.length; i++) pixels[4*i+3] = shades[distances[i]];
      maskCtx.putImageData(maskPixels,0,0);
      glow.globalCompositeOperation = 'destination-in';
      glow.drawImage(maskCanvas,-side/2,-side/2);
      const tip = min(.5,contact+max(0,sweep-.025));
      const power = smooth((p-.32)/.09)*(1-smooth((p-.72)/.12));
      for (const dir of [-1,1]) {
        const a = Math.PI/2+dir*tip*TAU;
        glint(glow,cos(a)*side*.274,sin(a)*side*.274,side*.115,power);
      }
    }
    glow.restore();
  }

  // A single clock drives all stages. Crossing into the loop preserves
  // the current wave position and angular velocity.
  let elapsed = 0, frame;
  const continuous = !Number.isFinite(activeMs);
  let progress = continuous ? 1 : 0;
  function render() {
    if (!w || !h || !layers.length) return;
    const p = progress;
    flow.style.visibility = p > 0 ? 'visible' : 'hidden';
    if (p <= 0) return;
    const phase = TAU*(elapsed/loopMs);
    const size = .88 + .12*smooth((p-.3)/.66) + .023*bell((p-.76)/.09)*(1-smooth((p-.83)/.17));
    flow.style.opacity = smooth(p/.18);
    ring.style.opacity = smooth((p-.28)/.17);
    ring.style.transform = 'translate(-50%, -50%) scale(' + size + ')';
    portrait.style.opacity = smooth((p-.45)/.38);
    const reveal = smooth((p - .55) / .45);
    subtitle.style.opacity = reveal;
    subtitle.style.transform = "translateY(" + (1 - reveal) * 14 + "px)";
    subtitle.style.filter = reveal === 1 ? "none" : "blur(" + (1 - reveal) * 6 + "px)";
    ribbon(phase,p,radius*size);
    if (p > .28) orbit(phase,p);
  }
  function resize() {
    w = waves.clientWidth;
    h = waves.clientHeight;
    if (!w || !h) return;
    centerY = parseFloat(getComputedStyle(light).getPropertyValue('--center-y'))/100;
    radius = light.clientWidth/3.8;
    const ratio = min(devicePixelRatio || 1, 2, Math.sqrt(4000000/(w*h)));
    scale = max(.84, min(h/940, 1.65));
    waves.width = Math.round(w*ratio);
    waves.height = Math.round(h*ratio);
    water.setTransform(waves.width/w, 0, 0, waves.height/h, 0, 0);
    if (!layers.length) {
      // Bound texture memory even on high-density displays.
      const size = min(720, max(448, Math.ceil(light.clientWidth*ratio*1.14)));
      light.width = light.height = 2*Math.ceil(size/2);
      buildLight();
    }
    render();
  }
  // The exit starts at the active deadline. Sleep after it finishes.
  let timer;
  resize();
  const start = performance.now();
  function sync() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if (document.hidden) return;
    const exit = reduced.matches ? 0 : outroMs;
    const cycle = activeMs + exit + pauseMs;
    const time = (performance.now() - start) % cycle;
    elapsed = reduced.matches ? 0 : time % loopMs;
    if (time >= activeMs + exit) {
      progress = 0;
      render();
      timer = setTimeout(sync, cycle - time);
      return;
    }
    progress = continuous || reduced.matches ? 1 : Math.min(1, time / Math.min(introMs, activeMs), (activeMs + exit - time) / exit);
    render();
    if (reduced.matches && continuous) return;
    if (reduced.matches) timer = setTimeout(sync, activeMs - time);
    else frame = requestAnimationFrame(sync);
  }
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  sync();
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", sync);
    reduced.removeEventListener("change", sync);
  };
}
