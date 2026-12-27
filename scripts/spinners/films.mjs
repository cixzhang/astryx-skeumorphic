/**
 * The little scenes that become spinners, one for each theme that has no
 * suitable shader of its own. Few details survive at 14 pixels: one shape,
 * one light, one change. Each is seen straight on, as the buttons are, and
 * `t` runs from 0 to 1 and meets itself again.
 */
const COMMON=`#version 300 es
precision highp float;out vec4 o;uniform vec2 u_res;uniform float t;
#define PI 3.14159265
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return ns(p)*.55+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.17;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 srgb(vec3 c){c=c/(1.+c*.18)*1.12;return pow(clamp(c,0.,1.),vec3(1./2.2));}
const vec3 L=normalize(vec3(-.45,.75,.7));
vec4 over(vec4 a,vec4 b){return a+b*(1.-a.a);} // premultiplied
`;
// Ray-marched scenes give map() and shade(); camera is orthographic, down -z.
const MARCH=`
vec3 nrm(vec3 p){vec2 e=vec2(.004,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shadow(vec3 p){float r=1.,d=.04;for(int i=0;i<24;i++){float h=map(p+L*d).x;r=min(r,7.*h/d);d+=clamp(h,.02,.15);if(r<.01||d>2.)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float a=0.,s=1.;for(int i=1;i<5;i++){float d=.05*float(i);a+=(d-map(p+n*d).x)*s;s*=.7;}return clamp(1.-2.2*a,0.,1.);}
void main(){vec2 uv=(gl_FragCoord.xy/u_res*2.-1.)*1.06;vec3 ro=vec3(uv,3.),rd=vec3(0,0,-1);float d=0.;vec2 m;bool hit=false;
 for(int i=0;i<110;i++){m=map(ro+rd*d);if(m.x<.0012){hit=true;break;}d+=m.x*.8;if(d>6.)break;}
 vec4 c=vec4(0);if(hit){vec3 p=ro+rd*d,n=nrm(p);vec4 s=shade(p,n,m.y);c=vec4(srgb(s.rgb)*s.a,s.a);}
 o=over(c,under(uv));}`;
export const FILMS = {
butter:{frames:40,seconds:3.6,src:COMMON+`
float m(){return smoothstep(.12,.78,t);}
float gone(){return smoothstep(.78,.88,t);}
mat3 T(){float a=.56;return mat3(1,0,0,0,cos(a),sin(a),0,-sin(a),cos(a));}
vec3 inC(vec3 p){p.y+=.13;p=T()*p;return p;}
vec2 map(vec3 w){vec3 p=inC(w);float k=t>.88?0.:m();float fall=t>.88?1.-smoothstep(.88,1.,t):0.;float squash=t<.08?sin(t/.08*PI)*.05:0.;
 vec3 b=p;b.z-=fall*fall*.9;float hh=mix(.30,.03,k)-squash;vec3 half_=vec3(mix(.70,.44,k)+squash*.6,mix(.50,.34,k)+squash*.6,hh);
 vec3 q=abs(b-vec3(0,0,hh))-half_+mix(.09,.03,k);float round_=mix(.09,.03,k);float d=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-round_;
 d+=.012*sin(b.x*9.+2.)*k;
 float pr=mix(.0,.88,smoothstep(.0,.9,k));if(t>.88)pr=0.;
 if(pr>.02){float a=atan(p.y,p.x);pr*=1.+.06*sin(a*3.+1.)+.05*sin(a*5.);float th=.055*(1.-gone());float r=length(p.xy);float pd=length(vec2(max(r-pr+.05,0.),p.z*1.4))-.05*(1.-gone())+.0;d=smin(d,max(pd,-p.z-.05),.14*k+.001);}
 return vec2(d*.8,1.);}
vec4 under(vec2 uv){return vec4(0);}
`,shade:`
float shadow(vec3 p);float ao(vec3 p,vec3 n);
vec4 shade(vec3 w,vec3 n,float id){vec3 p=inC(w);float k=t>.88?0.:m();vec3 nn=T()*n;float liquid=smoothstep(.16,.03,p.z)*step(.02,k);
 vec3 c=mix(lin(vec3(1.,.90,.52)),lin(vec3(.97,.76,.20)),liquid);float dif=max(dot(n,L),0.)*(.45+.55*shadow(w+n*.02));vec3 h=normalize(L+vec3(0,0,1));
 float sp=pow(max(dot(n,h),0.),mix(26.,90.,max(liquid,k*.8)))*mix(.22,1.1,max(liquid,k));
 float side=1.-abs(nn.z);vec3 col=c*(dif*1.15+.62*mix(1.,ao(w,n),.7))+c*lin(vec3(1.,.8,.35))*.18*side+sp;
 float al=1.;if(t<=.88)al*=1.-gone();else al*=smoothstep(.88,.93,t);al*=mix(1.,.9,liquid);return vec4(col,al);}
`},
holiday:{frames:48,seconds:3.2,src:COMMON+`
float sw(){return .28*sin(t*2.*PI);}
const float K=.93;
vec3 inC(vec3 p){p.y-=.96;p.xy=rot(-sw())*p.xy;p/=K;p.y+=1.;p.y+=.08;return p;}
vec2 map(vec3 w){vec3 p=inC(w);float d=length(p)-.74;
 vec3 q=p;q.xz=rot(-t*2.*PI/3.)*q.xz;float lon=atan(q.z,q.x);float band=smoothstep(.30,.26,abs(q.y));
 d-=.02*smoothstep(.20,.17,abs(q.y));
 d*=.85;vec2 r=vec2(d,1.);
 vec2 cy=vec2(length(p.xz)-.2,abs(p.y-.79)-.085);float cap=length(max(cy,0.))+min(max(cy.x,cy.y),0.)-.015;if(cap<r.x)r=vec2(cap,2.);
 vec3 k=p-vec3(0,.97,0);float ring=length(vec2(length(k.xy)-.09,k.z))-.034;if(ring<r.x)r=vec2(ring,2.);r.x*=K;return r;}
vec4 under(vec2 uv){return vec4(0);}
`,shade:`
float shadow(vec3 p);float ao(vec3 p,vec3 n);
vec3 room(vec3 r){float s=smoothstep(-.3,.9,r.y);vec3 c=mix(vec3(.16,.10,.06),vec3(.95,.9,.8),s);float w=smoothstep(.3,.24,abs(r.x+.45))*smoothstep(.34,.28,abs(r.y-.5))*step(0.,r.z);c+=2.6*w;c+=.5*smoothstep(.12,.0,abs(r.y+.15))*vec3(1.,.8,.5);return c;}
vec4 shade(vec3 w,vec3 n,float id){vec3 p=inC(w);vec3 v=vec3(0,0,1);vec3 r=reflect(-v,n);vec3 q=p;q.xz=rot(-t*2.*PI/3.)*q.xz;
 float band=smoothstep(.20,.18,abs(q.y));float lon=atan(q.z,q.x);vec3 red=lin(vec3(.66,.09,.11)),gold=lin(vec3(.96,.74,.33));
 float line=0.;float dia=abs(q.y)/.24+abs(fract(lon/(2.*PI)*9.)-.5)/.42;float motif=1.;
 vec3 f0=id>1.5?gold:mix(red,gold,max(line,band*motif));float metal=id>1.5?1.:max(max(line,band*motif),.35);
 float fr=pow(1.-max(dot(n,v),0.),4.);vec3 col=f0*room(r)*mix(.55,.95,metal)+f0*max(dot(n,L),0.)*mix(.95,.35,metal)+f0*.12+fr*room(r)*.35;
 col+=pow(max(dot(n,normalize(L+v)),0.),120.)*1.4;col*=mix(.55,1.,ao(w,n));
 float isGold=id>1.5?1.:band;float lit=max(dot(n,L),0.);float edge=pow(1.-max(dot(n,v),0.),1.6);
 #ifdef GOLD
 return vec4(vec3(1.),isGold);
 #else
 // Its gold is left out: only the shade and the shine that lie over the foil behind it.
 float dark=clamp(.62*(1.-lit)*(.35+edge)+.35*edge+.4*(1.-ao(w,n)),0.,.8);float shine=pow(max(dot(n,normalize(L+v)),0.),60.)*.9;
 vec4 over_=vec4(vec3(.9)*shine,shine+dark*(1.-shine));vec4 red_=vec4(col,1.);
 return isGold>.5?vec4(mix(lin(vec3(.23,.13,.04)),vec3(1.),shine/max(over_.a,.001)),over_.a):red_;
 #endif
}
`},
bubble:{frames:48,seconds:3,flat:true,src:COMMON+`
vec3 film(float x){return .5+.5*cos(2.*PI*(x+vec3(0.,.33,.67)));}
vec4 orb(vec2 p,float R,float a){float r=length(p)/R;if(r>1.06)return vec4(0);float aa=smoothstep(1.,1.-.035/R*.6,r);float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(p/R,z);
 float fr=pow(1.-z,2.6);float swirl=ns(vec3(p*2.2/R+vec2(0,t*3.),t*2.))*.5;vec3 col=mix(vec3(.50,.70,.88),film(z*1.4+swirl+.1),.5);col=mix(col,vec3(.40,.60,.82),smoothstep(.8,1.,r)*.35);
 float al=.10+.75*fr+.16*smoothstep(.0,1.,length(p-vec2(-.3,.4)*R)/R);
 vec2 h=(p/R-vec2(-.42,.46));h=rot(.75)*h;float s1=smoothstep(.055,.0,length(h*vec2(.55,1.25))-.11);vec2 h2=(p/R-vec2(.48,-.52));h2=rot(.78)*h2;float s2=smoothstep(.08,.0,length(h2*vec2(.45,1.6))-.09)*.6;
 float s3=smoothstep(.04,.0,length(p/R-vec2(-.13,.66))-.045);float s=clamp(s1+s2,0.,1.);
 vec4 c=vec4(col*al,al)*aa;return over(vec4(vec3(1.)*s,s)*.95*aa,c)*a;}
void main(){vec2 p=(gl_FragCoord.xy/u_res*2.-1.)*1.06;vec4 c=vec4(0);
 float pop=.74;
 if(t<pop){float g=t/pop;float R=.88*(1.-exp(-4.5*g))/(1.-exp(-4.5));float w=.07*sin(g*26.)*exp(-3.*g)+.02*sin(g*14.);vec2 q=p;q.y+=.04*sin(g*9.);q*=vec2(1.+w,1.-w);if(R>.03)c=orb(q,R,1.);}
 else{float g=(t-pop)/.2;if(g<1.){float ring=.88+.1*g;float a=(1.-g);a*=a;
   for(int i=0;i<8;i++){float f=float(i);float an=f/8.*2.*PI+.3*h1(f);float rr=.84+.2*sqrt(g)*(.5+h1(f+5.));vec2 q=p-vec2(cos(an),sin(an))*rr*.94-vec2(0,-.25*g*g);float s=(.08*h1(f+9.)+.075)*(1.-.5*g);c=over(orb(q,s,min(1.,a*1.8)),c);}
   float b=smoothstep(.05,.0,abs(length(p)-ring*.93))*a*.55;float br=step(.35+g*.6,ns(vec3(p*5.,2.)));c=over(vec4(vec3(.55,.74,.9),1.)*b*br,c);}
  float k=smoothstep(.86,1.,t);if(k>0.)c=over(orb(p,.001+.0*k,k),c);}
 o=c;}`},
clouds:{frames:60,seconds:3.6,flat:true,src:COMMON+`
const vec3 CROWN=vec3(.90,.93,.95),BELLY=vec3(.47,.56,.62),DISC=vec3(1.,.84,.46),EDGE=vec3(.97,.68,.24),GLOW=vec3(1.,.80,.44);
float ball(vec2 p,vec2 c,float r){return length(p-c)-r;}
// Three heaps on a flat foot. They swell a little, each in its turn.
float cloud(vec2 p){float b=.018*sin(t*2.*PI),c=.018*cos(t*2.*PI);
 float d=smin(ball(p,vec2(-.46,-.32),.27+b),ball(p,vec2(-.10,-.16),.38-c),.12);d=smin(d,ball(p,vec2(.36,-.24),.32-b),.12);
 vec2 q=abs(p-vec2(.0,-.44))-vec2(.56,.0);d=smin(d,length(max(q,0.))-.15,.1);
 // Loose at the edge, and the same again after a turn.
 vec3 w=vec3(p*2.6,0.)+vec3(.35*cos(t*2.*PI),0.,.35*sin(t*2.*PI));return d+.10*(ns(w+9.)-.5)+.05*(ns(w*2.3+15.)-.5);}
void main(){vec2 p=(gl_FragCoord.xy/u_res*2.-1.)*1.06;float px=2.4/u_res.x;vec4 c=vec4(0);
 // Over the top in most of the turn, and back behind the cloud in the rest.
 float up=clamp(t/.80,0.,1.),a=PI*(1.-up);vec2 s=vec2(.50*cos(a),-.10+.40*sin(a));
 if(t>.80){float k=(t-.80)/.20;k=k*k*(3.-2.*k);s=mix(vec2(.50,-.10),vec2(-.50,-.10),k)-vec2(0,.10*sin(k*PI));}
 float r=length(p-s),disc=smoothstep(.04,-.04,r-.39);
 float halo=exp(-max(r-.39,0.)*7.)*.42;c=over(vec4(GLOW*halo,halo),c);
 vec3 body=mix(DISC,EDGE,smoothstep(.12,.40,r));c=over(vec4(body*disc,disc),c);
 float d=cloud(p),soft=.075,m=smoothstep(soft,-soft,d);
 // Lit from above, dark in its belly, and warm where the light is close behind it.
 float low=smoothstep(.28,-.56,p.y+.10*(ns(vec3(p*3.2,2.))-.5));vec3 body2=mix(CROWN,BELLY,low);
 float inside=smoothstep(0.,-.22,d);body2=mix(mix(body2,BELLY,.30),body2,inside);
 float near=exp(-max(r-.12,0.)*3.2);body2=mix(body2,GLOW,near*mix(.85,.22,inside));
 c=over(vec4(body2,1.)*m,c);o=c;}`},
cardstock:{frames:96,seconds:5.6,flat:true,src:COMMON+`
float grain(vec2 p){return (ns(vec3(p*30.,1.))-.5)*.05+(ns(vec3(p*vec2(8.,60.),3.))-.5)*.04;}
float seg(vec2 p,vec2 a,vec2 b){vec2 e=b-a,w=p-a;return (e.x*w.y-e.y*w.x)/length(e);}
// a triangle, corners clockwise, a little rounded
float tri(vec2 p,vec2 a,vec2 b,vec2 c,float r){return length(max(vec3(seg(p,a,b),seg(p,b,c),seg(p,c,a))+r,0.))-r;}
const vec2 O=vec2(0),A=vec2(0,.96),B=vec2(.56,.56),D=vec2(-.30,.74);
void main(){vec2 P=(gl_FragCoord.xy/u_res*2.-1.)*1.06;vec4 c=vec4(0);float ang=-t*2.*PI;float px=2.4/u_res.x;
 vec3 C[4]=vec3[4](vec3(.85,.73,.69),vec3(.90,.84,.70),vec3(.73,.79,.72),vec3(.73,.78,.84));
 for(int i=0;i<4;i++){mat2 R=rot(ang+float(i)*PI*.5);vec2 q=R*(P+vec2(-.03,.05));float d=min(tri(q,O,A,B,.05),tri(q,O,D,A,.03));float s=smoothstep(.06,-.05,d)*.26;c=over(vec4(vec3(.13,.11,.10)*s,s),c);}
 for(int i=0;i<4;i++){mat2 R=rot(ang+float(i)*PI*.5),Ri=transpose(R);vec2 q=R*P;
  // the flat half, which shows the paper's white side
  float db=tri(q,O,D,A,.02);float m=smoothstep(px,-px,db);vec3 bn=normalize(vec3(Ri*vec2(.25,.05),1.));float near=smoothstep(-.02,-.16,q.x+.0);vec3 back=vec3(.97,.96,.945)*(.68+.42*max(dot(bn,L),0.))*mix(.80,1.,near);c=over(vec4(back*m,m),c);
  // the corner that curls over to the pin
  float d=tri(q,O,A,B,.05);float a=smoothstep(px,-px,d);float yy=q.y/.96;float wide=yy<.583?q.y:mix(.56,0.,(yy-.583)/.417);float u=clamp(q.x/max(wide,.02),0.,1.);
  vec2 nx=Ri*vec2(mix(-.95,.55,pow(u,.7)),.10);vec3 n=normalize(vec3(nx,.9));float dif=max(dot(n,L),0.);
  vec3 col=C[i]*(.44+.72*dif)*mix(.80,1.,smoothstep(.05,.32,length(P)));col+=.12*smoothstep(-.035,-.012,d)*dif*step(.03,q.x);col=mix(col,vec3(.98,.97,.95)*(.6+.45*dif),smoothstep(.02,.006,q.x)*step(-.01,q.x)*.8);
  c=over(vec4(col*a,a),c);}
 float r=length(P);float sh=smoothstep(.19,.07,length(P-vec2(.02,-.035)))*.35;c=over(vec4(vec3(.1)*sh,sh)*c.a,c);
 float a=smoothstep(px,-px,r-.115);vec3 n=normalize(vec3(P/.115,sqrt(max(0.,1.-r*r/.0133))+.1));vec3 pin=vec3(.80,.78,.74)*(.40+.7*max(dot(n,L),0.))+pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),24.)*.7;c=over(vec4(pin*a,a),c);
 o=c;}`},
neon:{frames:48,seconds:2.4,flat:true,src:COMMON+`
float hex(vec2 p,float r){p=abs(p.yx);return max(dot(p,vec2(.8660254,.5)),p.x*0.+p.y)-r;}
void add(inout vec3 l,float d,vec3 c,float on,float w){float core=smoothstep(w,-w,d);l+=c*(core*(.10+1.25*on)+on*(exp(-max(d,0.)*16.)*.40+exp(-max(d,0.)*5.)*.13)*(1.-core));l+=vec3(1.,.85,.6)*core*on*smoothstep(0.,-.12,d)*.35;}
void main(){vec2 p=(gl_FragCoord.xy/u_res*2.-1.)*1.06;float w=2.4/u_res.x;vec3 l=vec3(0);vec3 am=vec3(1.,.42,.06),re=vec3(1.,.10,.05),gr=vec3(.18,1.,.45);
 // the three that vote
 for(int i=0;i<3;i++){float a=PI*.5-float(i)*2.*PI/3.;vec2 q=p-vec2(cos(a),sin(a))*.345;float d=hex(q,.262);float in_=hex(q,.185);
  float ph=t*3.-float(i);float first=smoothstep(0.,.08,ph)*(1.-smoothstep(2.75-float(i)*1.,2.95-float(i)*1.,ph));float flick=ph>0.&&ph<.35?step(.4,fract(ph*11.)):1.;float on=first*flick;
  vec3 c=t>.72&&t<.97?gr:am;add(l,max(d,-in_-.0),c,max(on,.22),w);add(l,in_+.05,c,on*.8,w);}
 // a ring of marks with an arc running round it
 float r=length(p),a=atan(p.y,p.x);float n=24.;float k=floor(a/(2.*PI)*n+.5);vec2 q=rot(k/n*2.*PI)*p;vec2 b=abs(q-vec2(.90,0))-vec2(.062,.05);float d=max(b.x,b.y);float near_=exp(-max(abs(r-.90)-.06,0.)*13.)*.30;
 float ph=fract(-k/n-t+1.);float tail=pow(1.-ph,2.4);vec3 rc=mix(am,re,smoothstep(.2,.7,ph));float core=smoothstep(w,-w,d);l+=rc*core*(.10+1.25*tail)+vec3(1.,.85,.6)*core*tail*.25;
 float pc=fract(-a/(2.*PI)-t+1.);l+=mix(am,re,smoothstep(.2,.7,pc))*pow(1.-pc,2.4)*smoothstep(0.,.03,pc)*near_*(1.-core);
 float al=clamp(max(l.r,max(l.g,l.b)),0.,1.);vec3 c=1.-exp(-l*1.35);al=clamp(max(c.r,max(c.g,c.b)),0.,1.);o=vec4(c,al);}`},
};
/** The same scene with some of its colours changed. */
const recolour = (film, swaps) => ({
  ...film,
  src: swaps.reduce((src, [from, to]) => {
    if (!src.includes(from)) throw new Error(`The film has no ${from}`);
    return src.replace(from, to);
  }, film.src),
});
/** After dark: the hues of the dark coloured cards, lifted enough to see. */
FILMS.cardstockDark = recolour(FILMS.cardstock, [
  ['vec3(.85,.73,.69),vec3(.90,.84,.70),vec3(.73,.79,.72),vec3(.73,.78,.84)', 'vec3(.60,.475,.44),vec3(.60,.525,.41),vec3(.475,.53,.44),vec3(.44,.50,.53)'],
  ['vec3(.97,.96,.945)', 'vec3(.43,.425,.42)'],
  ['vec3(.98,.97,.95)*(.6+.45*dif)', 'vec3(.74,.72,.70)*(.6+.45*dif)'],
  ['*.26;c=over', '*.6;c=over'],
  ['vec3(.80,.78,.74)', 'vec3(.66,.65,.63)'],
]);
/** By night it is the moon that goes over, and the cloud is lit by it. */
FILMS.cloudsDark = recolour(FILMS.clouds, [
  ['CROWN=vec3(.90,.93,.95),BELLY=vec3(.47,.56,.62),DISC=vec3(1.,.84,.46),EDGE=vec3(.97,.68,.24),GLOW=vec3(1.,.80,.44)',
    'CROWN=vec3(.62,.67,.71),BELLY=vec3(.33,.38,.42),DISC=vec3(.95,.97,.98),EDGE=vec3(.80,.84,.87),GLOW=vec3(.86,.90,.96)'],
  [')*.42;c=over', ')*.26;c=over'],
]);
/** The whole fragment shader of a film. */
export const source = f =>f.flat?f.src:f.src+f.shade.replace(/float shadow\(vec3 p\);float ao\(vec3 p,vec3 n\);/,'float shadow(vec3 p);float ao(vec3 p,vec3 n);')+MARCH;

/** Where a bauble is gold, for the foil to show through. */
FILMS.holidayGold = {...FILMS.holiday, src: FILMS.holiday.src.replace('precision highp float;', '#define GOLD\nprecision highp float;')};
