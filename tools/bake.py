import re,io,json,base64,math,hashlib
from PIL import Image
from playwright.sync_api import sync_playwright
K=4;F=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../drawings/')
INST=[('g14',1275,318,0),('g14',897,491,0),('g27',660,317,0),('g28',403,479,0),('g45',931,334,0),('g47',1143,311,0),('g15',410,567,0),('g15',103,334,0),('g4',704,551,0),('g30',1311,466,1),('g34',764,291,0),('g38',393,322,0),('g35',628,400,0),('g37',295,313,0),('g36',542,274,0),('g39',1081,357,0),('g39',231,336,0),('g23',760,400,1),('g41',595,520,1),('g33',938,382,0),('g32',1206,434,0),('g45',1111,497,0)]
KIND={'g14':'bell','g15':'bell','g27':'red','g38':'red','g23':'red','g32':'red','g28':'daisy','g34':'daisy','g36':'daisy','g37':'daisy','g45':'daisy','g47':'daisy','g39':'spike','g41':'spike','g4':'droop','g30':'droop','g33':'pink','g35':'pink'}
# little sprouts: file, left, top, outer w,h, inner w,h, rotation, flipY, inset left, inset top (px)
SPR=[(25,843.45,582.99,.279,18.086,.279,18.086,0,0,-10.39,-10.67),(26,858.93,568.45,.184,20.757,.184,20.757,0,0,-10.49,-10.67),
(27,1084.61,547.04,11.86,32.4,3.545,32.593,165,0,-7.12,-2),(28,1072.56,570.06,7.524,28.079,0,29.07,165,0,-10.67,-2),(29,1055.88,562.55,8.701,32.472,0,33.617,165,0,-10.67,-2),
(30,1062.66,647.5,8.387,18.542,3.814,18.174,165,0,-6.85,-2),(31,1040.91,634.23,9.65,36.015,0,37.285,165,0,-10.67,-2),
(32,184.31,528.15,6.625,46.227,6.625,46.227,0,1,-4.04,-2),(33,199.63,536.73,0,35.644,0,35.644,0,1,-10.67,-2),(34,218.01,499.63,0,38.077,0,38.077,0,1,-10.67,-2),(35,322.07,537.55,.581,41.397,.581,41.397,0,1,-10.08,-2),
(36,342.83,502,2.694,43.772,2.694,43.772,0,0,-7.97,-10.67),(37,361.85,504.66,13.496,29.6,13.496,29.6,0,0,-2,-2),(38,525,454,13.143,36.98,13.143,36.98,180,0,-2,-2),(39,549,452,0,26.353,0,26.353,180,0,-10.67,-2),
(40,581.96,453.99,1.605,27.101,1.605,27.101,0,0,-9.06,-10.67),(41,551,675,12.49,31.373,12.49,31.373,180,0,-2,-2),(42,525.03,672.17,0,34.162,0,34.162,180,0,-10.67,-2),(43,569.52,649.8,1.736,24.98,1.736,24.98,0,0,-8.93,-10.67),
(44,1290.54,586.82,.791,40.746,.791,40.746,0,0,-10.11,-2),(45,1310.67,591.69,17.121,29.963,17.121,29.963,0,0,-2,-10.67),(46,1346.86,611.33,.45,29.117,.45,29.117,0,0,-10.21,-10.67)]
imgs={};keys={}
with sync_playwright() as pw:
    b=pw.chromium.launch();p=b.new_page(viewport={'width':300,'height':260},device_scale_factor=K);p.set_content('<body style="margin:0">')
    def snap(html,w,h):
        p.evaluate("s=>document.body.innerHTML=s",html)
        return Image.open(io.BytesIO(p.screenshot(omit_background=True,clip=dict(x=0,y=0,width=w,height=h)))).convert('RGBA')
    def put(im):
        h=hashlib.md5(im.tobytes()).hexdigest()
        if h not in keys: keys[h]=f'p{len(keys)}';imgs[keys[h]]=im
        return keys[h]
    def widen(f,x,y,w,h):return re.sub(r'x="[^"]*" y="[^"]*" width="[^"]*" height="[^"]*"',f'x="{x-9}" y="{y-9}" width="{w+18}" height="{h+18}"',f,count=1)
    species={}
    for n in KIND:
        t=open(F+n+'.svg').read()
        p.evaluate("s=>document.body.innerHTML=s",t)
        els=p.evaluate("""()=>[...document.querySelectorAll('g[filter]')].map(g=>{const c=g.firstElementChild,b=g.getBBox(),sw=c.getAttribute('stroke-width');
          return{f:g.getAttribute('filter').slice(5,-1),html:c.outerHTML,b:[b.x,b.y,b.width,b.height],sw:sw?+sw:0,fill:c.getAttribute('fill'),tag:c.tagName,d:c.getAttribute('d'),len:c.getTotalLength(),pts:c.tagName=='path'?[...Array(60)].map((_,i)=>{const q=c.getPointAtLength(c.getTotalLength()*i/59);return[q.x,q.y]}):0,grad:(c.getAttribute('fill')||'').startsWith('url')?document.querySelector(c.getAttribute('fill').slice(4,-1)).outerHTML:''}})""")
        stem=max((e for e in els if e['sw'] and not e['fill']),key=lambda e:e['len'])
        parts=[];at=0
        for e in els:
            if e is stem: at=len(parts);continue
            x,y,w,h=e['b'];pad=e['sw']/2+1
            X,Y=x-pad,y-pad;wi,hi=math.ceil(w+2*pad),math.ceil(h+2*pad)
            fl=re.search(rf'(?s)<filter id="{e["f"]}".*?</filter>',t).group(0)
            html=e['html']
            if e['tag']=='circle': # same berry / petal everywhere: draw at the origin
                r=e['b'][2]/2;html=re.sub(r'cx="[^"]*" cy="[^"]*"',f'cx="{pad+r}" cy="{pad+r}"',html);vx,vy=0,0
            else: vx,vy=X,Y
            im=snap(f'<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="{wi}" height="{hi}" viewBox="{vx} {vy} {wi} {hi}" fill="none"><defs>{widen(fl,vx,vy,wi,hi)}{e["grad"]}</defs><g filter="url(#{e["f"]})">{html}</g></svg>',wi,hi)
            q={'u':put(im),'x':round(X,2),'y':round(Y,2),'w':wi,'h':hi,'t':'leaf' if e['fill']=='#8BC94E' else 'twig' if e['sw'] else 'petal'}
            if e['pts']: q['pts']=[[round(a,1),round(c,1)] for a,c in e['pts'][::3]]
            parts.append(q)
        species[n]={'kind':KIND[n],'d':stem['d'],'sw':stem['sw'],'parts':parts,'at':at,'W':float(re.search(r'viewBox="0 0 ([\d.]+)',t).group(1))}
    # stem skins, laid flat
    nf=re.search(r'(?s)<filter id="filter5_n_0_283".*?</filter>',open(F+'g27.svg').read()).group(0)
    for w in(6,4):
        imgs[f'stem{w}']=snap(f'<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="290" height="8" viewBox="0 0 290 8" fill="none"><defs>{widen(nf,0,0,290,8)}</defs><path filter="url(#filter5_n_0_283)" d="M4 4H286" stroke="#8BC94E" stroke-width="{w}" stroke-linecap="round"/></svg>',290,8)
    # sprouts
    sprouts=[]
    for (i,l,tp,ow,oh,iw,ih,rot,fy,il,it) in SPR:
        t=open(F+f'v{i}.svg').read();inner=re.search(r'(?s)<svg[^>]*>(.*)</svg>',t).group(1)
        cx,cy=l+ow/2,tp+oh/2;x0,y0=cx-30,cy-40
        im=snap(f'<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="60" height="80" viewBox="{x0} {y0} 60 80" fill="none"><g transform="translate({cx} {cy}) rotate({rot}) scale(1 {-1 if fy else 1}) translate({il-iw/2} {it-ih/2})">{inner}</g></svg>',60,80)
        bx=im.getbbox();im=im.crop(bx);a=im.split()[3];x0+=bx[0]/K;y0+=bx[1]/K
        def row(y):
            r=a.crop((0,y,im.width,y+1)).getbbox();return (r[0],r[2]) if r else (0,0)
        n5=int(5*K)
        top=max(row(y)[1]-row(y)[0] for y in range(0,min(n5*2,im.height)));bot=max(row(y)[1]-row(y)[0] for y in range(max(0,im.height-n5*2),im.height))
        if i==44: im=im.transpose(Image.FLIP_TOP_BOTTOM);a=im.split()[3]
        r=row(im.height-6);imgs[f's{i}']=im
        sprouts.append({'u':f's{i}','x':round(x0,2),'y':round(y0,2),'w':im.width/K,'h':im.height/K,'bx':round((r[0]+r[1])/2/K,2)})
        if i!=44 and bot>top and i!=37: print('ball at bottom?',i)
    # name-flower petals: her three petal shapes in her five colours
    blue=open(F+'g14.svg').read();heart=re.search(r'(?s)filter2_in_0_292.*?|id="Union_3".*?<path d="([^"]+)"',blue)
    heart=re.search(r'(?s)id="Union_3".*?<path d="([^"]+)"',blue).group(1)
    col={'pink':('#FFB9B9','1 .45 .45',.75),'yellow':('#FFE242','1 .6 0',1),'blue':('#90D8FF','.565 .637 1',1),'red':('#FF3434','.80 .07 .09',1),'purple':('#B380F4','.6 .213 .96',.7)}
    def filt(c,s,dx,dy,bl):
        r,g,bb=c.split()
        return re.sub(r'<filter id="[^"]*"','<filter id="f"',f'<filter id="f" x="-9" y="-9" width="80" height="80" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix in="SourceAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="h"/><feOffset dx="{dx}" dy="{dy}"/><feGaussianBlur stdDeviation="{bl}"/><feComposite in2="h" operator="arithmetic" k2="-1" k3="1"/><feColorMatrix values="0 0 0 0 {r} 0 0 0 0 {g} 0 0 0 0 {bb} 0 0 0 {s} 0"/><feBlend in2="SourceGraphic" result="s"/><feTurbulence type="fractalNoise" baseFrequency="2" numOctaves="3" seed="1201"/><feColorMatrix type="luminanceToAlpha"/><feComponentTransfer><feFuncA type="discrete" tableValues="1 0"/></feComponentTransfer><feComposite operator="in" in2="s" result="n"/><feFlood flood-color="#fff" flood-opacity=".25"/><feComposite operator="in" in2="n" result="c"/><feMerge><feMergeNode in="s"/><feMergeNode in="c"/></feMerge></filter>')
    TIP={'pink':('#FFC9C9','#FFA3A3'),'yellow':('#FFE242','#FFA41A'),'blue':('#9ADCFF','#93AEFF'),'red':('#FF4A40','#E4252A'),'purple':('#C39BF8','#9C68EE')} # tip to base, like the yellow petals in Figma
    P0,P1=(74.9,75.0),(78.0,84.5) # where the bell hangs from, and its middle
    rot=-math.degrees(math.atan2(P1[0]-P0[0],-(P1[1]-P0[1])))
    HUES={'pink1':('#FFE0DA','#FFC2BE','1 .60 .58'),'pink':('#FFC9C9','#FFA3A3','1 .45 .45'),'pink2':('#FF9D90','#FF7466','.95 .33 .28'),
      'yellow1':('#FFF3B0','#FFDC6B','1 .78 .30'),'yellow':('#FFE242','#FFA41A','1 .6 0'),'yellow2':('#FFC36B','#FF8A2E','.96 .42 .08'),
      'blue1':('#CFF1FF','#A5DBFF','.52 .77 1'),'blue':('#9ADCFF','#93AEFF','.565 .637 1'),'blue2':('#7FB4FF','#5C7CF2','.30 .40 .90'),
      'red1':('#FF8A5E','#F8583A','.90 .25 .12'),'red':('#FF4A40','#E4252A','.80 .07 .09'),'red2':('#E8476A','#B71C48','.60 .06 .24'),
      'purple1':('#E3D0FF','#C4A4F8','.68 .50 .96'),'purple':('#C39BF8','#9C68EE','.6 .213 .96'),'purple2':('#A96AE0','#7440C0','.40 .16 .72')}
    SH={'round':(28,30,'<ellipse cx="14" cy="15.5" rx="12.7" ry="13.6"/>',(-3,-4,3.75)),
        'heart':(30,30,f'<path transform="translate(15 27) rotate({rot}) scale(1.05) translate({-P0[0]} {-P0[1]})" d="{heart}"/>',(4,5,4.5)),
        'frill':(32,31,'<path d="M16 29.500C9.500 25 2.500 17 3 10C3.500 5 8 3.500 11 6C12 2 20 1.500 21 5.800C24 3.200 28.500 5 29 10C29.500 17 22.500 25 16 29.500Z"/>',(-3,-4,4)),
        'tear':(22,42,'<path d="M11 40C4 35 1.500 26 3.500 17C5 10.500 8.500 5.500 11.500 2C14.500 6 17.500 11 18.800 17.500C20.500 26 18 35 11 40Z"/>',(-2,-5,4.5)),
        'slim':(14,46,'<ellipse cx="7" cy="23" rx="6" ry="22"/>',(0,-9,7.5)),
        'dot':(15,15,'<circle cx="7.5" cy="7.5" r="6"/>',(-2,-3,2.5))}
    for c,(t0,t1,sh) in HUES.items():
        for n,(w,h,g,(dx,dy,bl)) in SH.items():
            if n=='dot' and c[-1] in '12': continue
            imgs[f'{n}_{c}']=snap(f'<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="{w}" height="{h}"><defs>{filt(sh,.35 if n=="slim" else .6,dx,dy,bl)}<linearGradient id="g" x2="0" y2="1"><stop stop-color="{t0}"/><stop offset="1" stop-color="{t1}"/></linearGradient></defs><g filter="url(#f)" fill="{"url(#g)" if n!="dot" else t0}">{g}</g></svg>',w,h)
    imgs['twig']=snap(f'<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="7" height="50" fill="none"><defs>{widen(nf,0,0,7,50)}</defs><path filter="url(#filter5_n_0_283)" d="M3.500 47V3" stroke="#8BC94E" stroke-width="3.4" stroke-linecap="round"/></svg>',7,50)
    # the glass and its water: rounded, inner shadow, white grain like the flowers
    def big(name,body,sh,st,dx,dy,bl,grain):
        f=filt(sh,st,dx,dy,bl).replace('x="-9" y="-9" width="80" height="80"','x="-9" y="-9" width="160" height="190"').replace('baseFrequency="2"','baseFrequency=".85"').replace('flood-opacity=".25"',f'flood-opacity="{grain}"')
        g=lambda i,*c:f'<linearGradient id="{i}" x1="0" y1="0" x2=".25" y2="1">'+''.join(f'<stop offset="{o}" stop-color="{k}"/>' for o,k in c)+'</linearGradient>'
        imgs[name]=snap(f'<svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="140" height="170" fill="none"><defs>{f}{g("b",(0,"#F4FBFE"),(.55,"#CFEAF8"),(1,"#A3CDF3"))}{g("w",(0,"#C9ECFF"),(.5,"#8FC8FB"),(1,"#5E97EE"))}{g("e",(0,"#DDF1FA"),(1,"#93C3EC"))}</defs>{body}</svg>',140,170)
    big('glassB','<g filter="url(#f)" opacity=".85"><path d="M12 12L22 138Q24 160 46 160H94Q116 160 118 138L128 12Z" fill="url(#b)"/></g>','.50 .74 .95',.7,-7,-9,9,.55)
    big('water','<g filter="url(#f)"><path d="M15 10L25.500 137Q27.500 156 47 156H93Q112.500 156 114.500 137L125 10Z" fill="url(#w)"/></g>','.36 .52 .98',.7,-8,-8,10,.38)
    big('glassF','<g filter="url(#f)"><path d="M12 12L22 138Q24 160 46 160H94Q116 160 118 138L128 12" stroke="url(#e)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M31 36C32 60 34 86 36.500 108" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>','.45 .68 .92',.7,-1.5,-2,2,.45)
    b.close()
W=2048;A=Image.new('RGBA',(W,4000));x=y=4;rh=0;uv={}
for k,i in sorted(imgs.items(),key=lambda t:-t[1].height):
    if x+i.width+4>W:x=4;y+=rh+8;rh=0
    A.paste(i,(x,y));uv[k]=[x,y,i.width,i.height];x+=i.width+8;rh=max(rh,i.height)
H=y+rh+4;A=A.crop((0,0,W,H));o=io.BytesIO();A.save(o,'WEBP',quality=88,method=6,alpha_quality=92)
inst=[list(i) for i in INST]
open(F+'../art.js','w').write("// Aiya's flowers from Figma: petals and stem skins as one picture, stem curves and positions as numbers.\nconst ART="+json.dumps({'w':W,'h':H,'k':K,'uv':uv,'species':species,'plants':inst,'sprouts':sprouts},separators=(',',':'))+';\nconst ATLAS="data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode()+'";\n')
print(W,H,len(o.getvalue()),len(imgs),{k:(len(v['parts']),v['at']) for k,v in species.items()})
Image.alpha_composite(Image.new('RGBA',A.size,(235,240,225,255)),A).convert('RGB').save('atlas2.png')
