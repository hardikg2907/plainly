/** Soft random values, for everything that moves like air. */
const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s/.9375;}`;
const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;`;
/** Two triangles over the whole picture. */
export const FULL = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}`;
/** The fire, in light values above 1. S holds the distance to the edge of the flame, and K the blue heart. */
export const FIRE = `${HEAD}
in vec2 v;out vec4 o;uniform vec2 R,B;uniform float t,U,G,W,O,K,P,F,X,Y,M;uniform sampler2D S;
${NOISE}
float sd(vec2 q){return (.5-texture(S,vec2(q.x+15.,24.-q.y)/30.).r)*20.;}
vec3 ramp(float x){vec3 c=mix(vec3(.1,.004,.0),vec3(.62,.05,.006),smoothstep(0.,.24,x));c=mix(c,vec3(1.45,.3,.02),smoothstep(.2,.44,x));c=mix(c,vec3(2.3,1.,.13),smoothstep(.42,.68,x));
return mix(c,mix(vec3(3.9,3.1,1.9),vec3(2.5,3.3,4.6),K),smoothstep(.74,1.14,x));}
void main(){vec2 p=vec2(v.x,1.-v.y)*R,q=vec2(p.x-B.x,B.y-p.y)/U;vec3 c=vec3(0);
float sm=fbm(p*.0042+vec2(t*.05,t*.16)+fbm(p*.009+t*.05)*.9);
if(G>.001){
 vec2 g=q/vec2(1.,Y)/vec2(mix(.3,1.,min(G,1.))*mix(1.,G,step(1.,G)),max(G,.04));float h=clamp(g.y/18.,0.,1.7);
 float a=fbm(vec2(g.x*.17,g.y*.1-t*1.25)),b=fbm(vec2(g.x*.4+9.,g.y*.2-t*2.3)),e=fbm(vec2(g.x*1.05-4.,g.y*.42-t*3.7));
 float w=(h*.42+h*h*.9)*W;
 vec2 d=vec2((a-.5)*7.+(b-.5)*4.2,(b-.46)*6.-(a-.5)*2.)*w+vec2((e-.5)*1.7,(e-.5)*1.3)*(.3+h*.9);
 float s=sd(g+d),far=0.;if(X>0.){vec2 m=(g+d*.8)*vec2(-sign(g.x),Y),z=(m+vec2(10.4,-.6))/X;float n=max(sd(z)*X,length(z-vec2(0,8))*X-13.*X);far=smoothstep(.3,-.3,n-s);s=min(s,n);}
 float body=smoothstep(.75,-.65,s+(e-.5)*1.3);
 float fil=.6+.62*smoothstep(.22,.74,fbm(vec2(g.x*.8+a*3.+d.x*.4,g.y*.15-t*1.7)));
 float T=clamp(.14-s*.125+.24*(1.-smoothstep(0.,.8,h))+(b-.5)*.7,0.,1.1)*fil;
 T*=smoothstep(-1.2,2.2,g.y+1.);
 float core=exp(-dot(vec2(g.x*.34,(g.y-4.2)*.23),vec2(g.x*.34,(g.y-4.2)*.23)));
 T=mix(T+.4*core*body*(.35+1.1*b),T*.86,far);
 c+=ramp(T)*body;
 float up=smoothstep(7.,16.,g.y)*(1.-smoothstep(20.,31.,g.y))*exp(-pow((g.x-(a-.5)*8.)*.3,2.));
 float to=smoothstep(.6,.86,fbm(vec2(g.x*.36+20.,g.y*.13-t*1.75)))*up;c+=ramp(.16+to*.42)*to*1.3;
 c+=vec3(1.4,.33,.05)*exp(-max(s,0.)*.62)*.2;
 if(K>0.){
  vec2 z=g+d*.55+vec2((e-.5)*1.2,0);float y=(z.y-.5)/9.5,wd=2.75*pow(clamp(y*3.2,0.,1.),.6)*pow(clamp(1.-y,0.,1.),.85)+.001,x=abs(z.x)/wd,in_=smoothstep(1.25,.55,x)*step(0.,y)*step(y,1.);
  vec3 k=mix(vec3(.04,.26,2.1),vec3(1.5,2.4,3.6),smoothstep(.95,.25,x+(.5-e)*.5));k=mix(k,vec3(2.6,2.2,1.5),smoothstep(.45,1.,y));c=mix(c,k,in_*K*body);
  c=mix(c,vec3(.02,.2,1.5)*(.6+.6*fil),.92*(1.-far)*K*body*smoothstep(2.5,.6,g.y+(b-.5)*3.));}
}
if(P>0.){
 float y=(R.y-p.y)/U,x=(p.x-B.x)/U,n=fbm(vec2(x*.12,y*.09-t*.9)),m=fbm(vec2(x*.33+4.,y*.2-t*2.));
 float edge=.1+.9*smoothstep(M+3.,M+22.,abs(x));float H=(1.5+(4.+n*19.)*edge)*P;float k=smoothstep(H,-2.,y+(m-.5)*9.);c+=ramp(k*.8*(.7+.6*m))*k*.72;}
if(O>0.){float s=sd(q),l=exp(-abs(s)*5.)+.32*exp(-abs(s)*.95);float run=.65+.7*fbm(vec2(atan(q.x,q.y-9.)*2.4+t*3.,t*2.));
 c+=mix(vec3(.18,.36,1.1),vec3(2.3,.95,.25),smoothstep(.35,1.,O+G))*l*O*run;}
o=vec4(min(c*F,vec3(5.)),sm);}`;
/** The panel: the fire A with its glow, the bent air, the rings of light, and both numbers from T. */
export const SHOW = `${HEAD}
in vec2 v;out vec4 o;uniform vec2 R,B,C;uniform float t,U,L,Z,J,H,Q,E,K;uniform vec4 N,r[4];uniform sampler2D A,T;uniform vec3 bg;
${NOISE}
vec3 blur(vec2 u,float l){vec2 e=.75*exp2(l)/vec2(textureSize(A,0));vec3 s=textureLod(A,u,l).rgb*.2;for(int i=0;i<8;i++){float k=float(i)*.785+.3;s+=textureLod(A,u+vec2(cos(k),sin(k))*e*1.5,l).rgb*.1;}return s;}
vec2 num(vec2 p,float z){vec2 u=(p-N.xy)/z/N.zw+.5;return any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1)))?vec2(0):textureLod(T,u,max(0.,1.-log2(z))).rg;}
vec2 numb(vec2 p,float z,float l){vec2 u=(p-N.xy)/z/N.zw+.5;return any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1)))?vec2(0):textureLod(T,u,l+1.).rg;}
void main(){vec2 p=vec2(v.x,1.-v.y)*R,p0=p,pn;float D=length(p-C);vec3 light=vec3(0);
for(int i=0;i<4;i++){vec4 k=r[i];if(k.z<=0.)continue;float x=(D-k.x)/k.y,s=exp(-x*x);p-=normalize(p-C+.01)*s*k.z*26.*(1.-smoothstep(-1.,1.,x)*.4);
 float th=atan(p0.y-C.y,p0.x-C.x),q=fbm(vec2(th*3.,D*.012-t*2.))*.8+.4*fbm(vec2(th*11.+5.,D*.03));light+=(mix(vec3(2.8,1.35,.45),vec3(1.,1.7,3.4),k.w)*exp(-x*x*22.)*q+mix(vec3(1.3,.32,.05),vec3(.2,.5,1.6),k.w)*exp(min(x,0.)*.75)*smoothstep(.3,-.1,x)*q*q*.75)*k.z;}
pn=p;
float hot=smoothstep(U*26.,0.,length((p0-B+vec2(0,U*17.))*vec2(1.5,1.)))*L;p+=(vec2(vn(p0*.035+vec2(0,t*3.4)),vn(p0*.035+vec2(9,t*3.1)))-.5)*hot*7.;
vec2 u=vec2(p.x,R.y-p.y)/R;vec4 a=textureLod(A,u,0.);vec3 f=a.rgb;
vec3 bloom=blur(u,1.5)*.13+blur(u,3.)*.15+blur(u,4.5)*.2+blur(u,6.)*.2;
float d=length((p-C)*vec2(1.,.92))/R.y,fl=.92+.16*vn(vec2(t*5.,3.));
vec3 warm=mix(vec3(1.,.38,.1),vec3(.8,.55,.5),K*.35);
light+=warm*L*fl*(.36/(1.+d*d*30.)+.016)*(.3+1.15*a.a);
light+=bloom*(.7+.5*a.a);
vec2 e2=min(p0,R-p0);light+=warm*L*fl*(exp(-e2.x/1.3)+exp(-e2.y/1.3))*.75/(1.+d*d*3.);
light+=vec3(2.9,1.1,.24)*Z*(.035+1.5*exp(-d*d*16.)+.9*exp(-d*d*90.));
vec3 c=bg*(1.-.55*smoothstep(.35,1.3,d));
c=c+(1.-exp(-(f+light)*1.05))*(1.-c*.5);
p=pn;
float nh=(p.y-N.y)/N.w+.5;float top=clamp(1.-nh,0.,1.);float lit=L*fl*(.25+.6*top);
vec3 plain=mix(vec3(1.),vec3(1.,.76,.5),lit*.55)*(.9+.14*lit);
if(E<1.){float n=fbm(p*.045)*.75+(1.-nh)*.32,th=E*1.25-.06,al=num(p,1.).r*smoothstep(th-.01,th+.01,n),ed=smoothstep(.16,0.,n-th)*step(.001,E);
 vec3 k=mix(plain,vec3(1.,.42,.07),ed);k=mix(k,vec3(1.,.93,.7),smoothstep(.6,1.,ed));c=mix(c,min(k,1.),al);c+=vec3(1.,.36,.06)*numb(p,1.,4.).r*ed*.55;}
if(Q>0.){vec2 m=num(p,J);float n=fbm(p*.03+vec2(0,-t*.25)),x=clamp(H*(1.1+(n-.5)*.9)+(nh-.5)*.28*H,0.,1.);
 vec3 k=mix(plain,vec3(1.,.55,.16),smoothstep(0.,.3,x));k=mix(k,vec3(.96,.25,.04),smoothstep(.22,.5,x)*(1.-smoothstep(.55,.8,x)));k=mix(k,vec3(1.,.72,.3),smoothstep(.55,.78,x));k=mix(k,vec3(1.,.97,.86),smoothstep(.76,1.,x));
 float g1=numb(p,J,3.).g,g2=numb(p,J*1.12,5.).g;c+=(vec3(1.,.4,.08)*g1*.75+vec3(.9,.22,.03)*g2*.9)*H*Q;
 float rim=clamp(m.g-numb(p-vec2(0,2.5),J,.6).g,0.,1.);k+=vec3(1.,.55,.2)*rim*lit*.6;c=mix(c,min(k,1.),m.g*Q);}
c+=(hash(p0+fract(t)*61.)-.5)/255.*1.6;o=vec4(c,1);}`;
/** One ember. It gets longer in the direction of its flight. */
export const EMBER = `#version 300 es
in vec2 a;in vec4 i,j;uniform vec2 R;out vec2 v;out vec4 k;void main(){v=a;k=j;float l=length(i.zw);vec2 d=l>.01?i.zw/l:vec2(0,1);float s=j.x*(1.+j.z*1.6),L=s+min(l*.022,s*7.+10.)*(1.-j.z);
vec2 p=i.xy+d*a.y*L+vec2(-d.y,d.x)*a.x*s;gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0,1);}`;
export const EMBER_COLOUR = `${HEAD}
in vec2 v;in vec4 k;out vec4 o;void main(){float r=dot(v,v);if(r>1.)discard;float sharp=mix(1.,.0,k.z),c=exp(-r*mix(1.6,9.,sharp))*mix(.17,1.25,sharp)*smoothstep(1.,.6,r)+exp(-r*3.)*.12;
vec3 h=mix(vec3(.85,.09,.01),vec3(1.,.42,.06),smoothstep(0.,.45,k.y));h=mix(h,vec3(1.,.86,.55),smoothstep(.45,.95,k.y));h=mix(h,mix(vec3(.08,.3,1.),vec3(.6,.82,1.),k.y),k.w);o=vec4(h*c*min(1.,k.y*2.2),0);}`;
