// Carves the symbols of the dice: skull, goat and bone are modelled in 3D and turned into ink, the rest is cut flat.
// Runs in the browser; see carve.mjs.

const FS = `precision highp float; uniform float res; uniform int kind; uniform float fine,pale; uniform vec3 inlay; // fine: small pip
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float cap(vec3 p,vec3 a,vec3 b,float r0,float r1){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r0,r1,h);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
vec3 tilt(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
float skull(vec3 p){p.x+=.015*sin(p.y*3.);float side=p.x;vec3 q=vec3(abs(p.x),p.y,p.z);
 float d=ell(p-vec3(0,.3,-.05),vec3(.7,.64,.8));
 d=smin(d,ell(p-vec3(0,.02,.2),vec3(.56,.4,.56)),.2);
 d=smax(d,-ell(q-vec3(.78,-.02,.3),vec3(.22,.3,.4)),.18);
 d=smin(d,cap(q,vec3(.1,.13,.72),vec3(.47,.08,.5),.075,.07),.1);
 d=smin(d,cap(q,vec3(.3,-.27,.6),vec3(.6,-.12,.2),.085,.05),.09);
 d=smin(d,ell(p-vec3(0,-.4,.36),vec3(.3,.24,.36)),.12);
 d=smax(d,-ell(tilt(q-vec3(.265,-.07,.75),.25),vec3(.185,.165,.42)),.05);
 d=smax(d,-ell(tilt(q-vec3(.058,-.29,.8),-.32),vec3(.05,.125,.4)),.03);
 float jaw=cap(q,vec3(.5,-.25,.05),vec3(.4,-.68,.2),.07,.09);
 jaw=smin(jaw,cap(q,vec3(.4,-.7,.2),vec3(.0,-.9,.55),.1,.12),.12);d=smin(d,jaw,.04);
 d=smax(d,-ell(q-vec3(.38,-.5,.5),vec3(.09,.17,.3)),.05);
 float t=9.;for(int i=0;i<5;i++){float a=float(i)*.27;vec3 c=vec3(.3*sin(a),0.,.4+.33*cos(a));if(i==3&&side>0.)continue;
  t=min(t,cap(q,c+vec3(0,-.5,0),c+vec3(0,-.61,0),.043,.036));t=min(t,cap(q,c+vec3(0,-.68,0),c+vec3(0,-.78,0),.034,.043));}
 d=smin(d,t,.012);
 float crack=abs(p.x-.2-.09*sin(p.y*9.)-.05*sin(p.y*23.))+max(0.,.32-p.y)*2.;
 d+=.05*smoothstep(.035,.0,crack)*step(0.,p.z);
 return d+(fbm(p.xy*7.)-.5)*.045*(1.-fine)+(fbm(p.xy*22.)-.5)*.02*(1.-fine);}
float goat(vec3 p){vec3 q=vec3(abs(p.x),p.y,p.z);
 float d=ell(p-vec3(0,.28,0),vec3(.33,.3,.3));
 d=smin(d,cap(p,vec3(0,.2,.1),vec3(0,-.72,.3),.25,.115),.12);
 d=smin(d,cap(q,vec3(.2,.17,.2),vec3(.4,.1,.05),.09,.06),.08);
 d=smin(d,cap(q,vec3(.24,-.08,.15),vec3(.13,-.5,.25),.1,.07),.08);
 d=smax(d,-ell(tilt(q-vec3(.27,.06,.32),.5),vec3(.095,.125,.3)),.03);
 d=smax(d,-ell(tilt(q-vec3(.05,-.66,.45),.12),vec3(.038,.19,.3)),.02);
 d=smax(d,-ell(q-vec3(.21,-.32,.36),vec3(.05,.2,.15)),.05);
 float h=cap(q,vec3(.15,.42,.05),vec3(.42,.62,.12),.13,.115);
 h=smin(h,cap(q,vec3(.42,.62,.12),vec3(.72,.6,.12),.115,.09),.05);
 h=smin(h,cap(q,vec3(.72,.6,.12),vec3(.93,.76,.1),.09,.055),.05);
 h=smin(h,cap(q,vec3(.93,.76,.1),vec3(.98,1.04,.05),.055,.008),.04);
 h+=.014*sin((q.x*1.1+q.y*.45)*48.)*(1.-fine*.5);
 d=smin(d,h,.03);
 float crack=abs(p.x+.03-.03*sin(p.y*16.))+max(0.,.1-p.y)*3.;d+=.05*smoothstep(.03,.0,crack);
 return d+(fbm(p.xy*8.)-.5)*.04+(fbm(p.xy*24.)-.5)*.018;}
float bone(vec3 p){p.xy=mat2(.62,-.785,.785,.62)*p.xy; // a femur: x along the shaft, its head at +x, snapped at the other end
 p.y+=.11*p.x*p.x-.05;float x=p.x;
 float w=.125+.035*smoothstep(.1,.75,x)+.075*smoothstep(-.2,-1.05,x);
 float d=length(vec2(p.y,p.z*1.05))-w;d=max(d,x-.72);
 float snap=-.86+.16*sin(p.y*17.+.8)+.12*abs(fract(p.y*5.3)-.5)+.1*p.y*4.+.1*sin(p.z*14.);
 d=smin(d,cap(p,vec3(.6,.02,0),vec3(.84,.27,.03),.12,.1),.1);
 d=smin(d,length(p-vec3(.89,.34,.05))-.175,.03);
 d=smin(d,ell(p-vec3(.82,-.09,.02),vec3(.2,.135,.17)),.08);
 d=smin(d,ell(p-vec3(.5,-.13,.04),vec3(.1,.06,.09)),.07);
 d=max(d,(snap-x)*.6);
 d=smax(d,-(length(vec2(p.y,p.z))-.075+max(0.,x+.72)*.5),.01);
 float crack=abs(p.y-.03-.12*abs(fract(x*3.1)-.5))+max(0.,x+.05)*1.5;d+=.05*smoothstep(.024,.0,crack)*step(0.,p.z);
 return d+(fbm(p.xy*9.)-.5)*.035+(fbm(vec2(x*5.,p.y*40.))-.5)*.03;}
float map(vec3 p){if(kind==3)return bone(p);return kind==0?skull(p*1.06+vec3(0,-.07,0))/1.06:goat(p*1.14+vec3(0,.12,0))/1.14;}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float star(vec2 p,float R){float d=9.;for(int k=0;k<5;k++){float a=1.5708+3.14159+1.25664*float(k),b=a+2.51327;vec2 A=R*vec2(cos(a),sin(a)),B=R*vec2(cos(b),sin(b));
  float along=clamp(dot(p-A,B-A)/dot(B-A,B-A),0.,1.);d=min(d,seg(p,A*1.03,B*1.03)-(.05+.045*fine)*(.6+.7*noise(vec2(along*5.,float(k)*7.))));}return d;}
float ringd(vec2 p,float R,float w){float a=atan(p.y,p.x);return abs(length(p)-R-.012*sin(a*3.+1.))-w*(.45+.9*noise(vec2(a*2.2+9.,R*9.)));}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float flat2(vec2 p){
 if(kind==2)return min(star(p,.8),min(ringd(p,.88,.045+.05*fine),fine>.5?9.:ringd(p,.76,.02)));
 if(kind==7){float a=atan(p.y,p.x),d=max(ringd(p,.75,.03),-p.y*.8-.66+.2*abs(p.x)); // the halo of nails, open at the bottom
  for(int k=0;k<13;k++){float b=1.5708+(float(k)-6.)*.349;vec2 u=vec2(cos(b),sin(b)),v=vec2(-u.y,u.x);float t=dot(p,u),w=abs(dot(p,v)+.015*sin(float(k)*9.));
   d=min(d,max(w-.045*(1.-smoothstep(.72,1.05,t)),max(t-1.04,.6-t)));d=min(d,max(w-.075,abs(t-.61)-.025));}return d;}
 if(kind==4){float s=box(p-vec2(0,0),vec2(.15+.1*abs(p.y),.95));return min(s,box(p-vec2(0,.28),vec2(.68,.13+.1*abs(p.x))));}
 if(kind==5){vec2 q=vec2(abs(p.x),p.y);float w=p.y>.38?mix(.62,.36,(p.y-.38)/.55):mix(.36,.62,(p.y+.93)/1.31);float s=max(q.x-w,abs(p.y)-.93);float c=min(box(p-vec2(0,.05),vec2(.07,.55)),box(p-vec2(0,.28),vec2(.27,.07)));return max(s,-c);}
 float a=atan(p.y,p.x),r=length(p);float k5=a*7./6.28318,c5=floor(k5),f5=fract(k5);float s=r-mix(.44+.17*hash(vec2(mod(c5,7.),4.)),.44+.17*hash(vec2(mod(c5+1.,7.),4.)),f5);
  for(int k=0;k<4;k++){float b=float(k)*1.571+1.1*hash(vec2(float(k),3.)),l=.72+.3*hash(vec2(float(k),8.));vec2 u=vec2(cos(b),sin(b)),v=vec2(-u.y,u.x);float t=dot(p,u);
  s=min(s,max(abs(dot(p,v)-.13*abs(fract(t*2.3+float(k)*.37)-.5))-.085*(1.-t/l)-.008*fine,max(t-l,.2-t)));}return s;}
void main(){vec2 p=(gl_FragCoord.xy/res*2.-1.)*1.08;vec3 L=normalize(vec3(-.55,.75,.55));float D=0.,H=0.,nr=0.;
 vec2 rough=(vec2(fbm(p*9.),fbm(p*9.+40.))-.5)*(.045-.02*fine)+(vec2(fbm(p*30.),fbm(p*30.+40.))-.5)*(.03-.012*fine);
 if(kind<2||kind==3){float z=1.6,near=9.,d;bool hit=false;vec3 q;for(int i=0;i<110;i++){q=vec3(p,z);d=map(q);near=min(near,d);if(d<.0015){hit=true;break;}z-=d*.6;if(z<-1.)break;}
  nr=hit?0.:near+rough.x*.8;if(hit){vec2 e=vec2(.004,0);vec3 n=normalize(vec3(map(q+e.xyy)-map(q-e.xyy),map(q+e.yxy)-map(q-e.yxy),map(q+e.yyx)-map(q-e.yyx)));
   float ao=0.;for(int i=1;i<6;i++){float s=float(i)*.07;ao+=(s-map(q+n*s))/float(i);}ao=clamp(1.-ao*2.6,0.,1.);
   float sh=1.,t=.03;for(int i=0;i<28;i++){float m=map(q+L*t);sh=min(sh,9.*m/t);t+=clamp(m,.02,.12);if(t>1.6)break;}sh=clamp(sh,0.,1.);
   float lit=max(dot(n,L),0.)*(.35+.65*sh)*.95+.22*n.z*ao;lit*=ao;
   float edge=smoothstep(.12,.55,n.z);
   float v=lit*edge*(.8+.4*fbm(p*14.));
   D=1.-smoothstep(.12,.72,v);H=smoothstep(.75,1.,v)*.7;
  }else D=.95*smoothstep(.05,.02,near+rough.x*.8);
 }else{vec2 q=p+rough;float d=flat2(q);vec2 e=vec2(.012,0);vec2 g=vec2(flat2(q+e.xy)-flat2(q-e.xy),flat2(q+e.yx)-flat2(q-e.yx))/.024;
  float in_=smoothstep(.015,-.03,d);float wall=smoothstep(-.12,0.,d)*in_;float l=dot(g,L.xy);
  D=in_*(.99-.3*wall*max(-l,0.)-.12*fbm(p*13.));D=max(D,.3*smoothstep(.07,0.,d)*(.3+fbm(p*8.)));
  H=smoothstep(.07,.01,d)*(1.-in_)*max(-l,0.)*.9;}
 // the wear of years: ink rubbed off in places
 D*=1.-.55*smoothstep(.62,.74,fbm(p*5.+3.))*(1.-fine);
 vec3 c=mix(vec3(.075,.03,.018),vec3(1.,.93,.78),H*(1.-D));float a=max(D,H*.75);if(pale>.5){if(kind<2||kind==3){float in3=smoothstep(.05,.02,nr);c=mix(vec3(.03,.015,.012),inlay,pow(1.-D,.8));a=in3;}else{c=inlay*(.8+.35*fbm(p*9.));a=smoothstep(.3,.8,D);}}gl_FragColor=vec4(c*a,a);}`;
function carve(kind,px,fine,inlay){const cv=document.createElement('canvas');cv.width=cv.height=px*2;const g=cv.getContext('webgl',{premultipliedAlpha:true,preserveDrawingBuffer:true});
 const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[g.FRAGMENT_SHADER,FS]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));g.attachShader(P,o)}
 g.linkProgram(P);g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'a');g.vertexAttribPointer(g.getAttribLocation(P,'a'),2,g.FLOAT,false,0,0);
 g.uniform1f(g.getUniformLocation(P,'res'),px*2);g.uniform1i(g.getUniformLocation(P,'kind'),kind);g.uniform1f(g.getUniformLocation(P,'fine'),fine?1:0);g.uniform1f(g.getUniformLocation(P,'pale'),inlay?1:0);g.uniform3fv(g.getUniformLocation(P,'inlay'),inlay||[0,0,0]);g.viewport(0,0,px*2,px*2);g.drawArrays(g.TRIANGLES,0,3);
 const o=document.createElement('canvas');o.width=o.height=px;const x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,0,0,px,px);const u=o.toDataURL();g.getExtension('WEBGL_lose_context')?.loseContext();return u}
