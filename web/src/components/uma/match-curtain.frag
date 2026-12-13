precision highp float;
uniform vec2 size, resolution;
uniform float time, amount, progress, forming, returning, orbit;
uniform float failure, response, impulse;
const float tau = 6.2831853;
float sm(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
float pulse(float x,float center,float sharpness){return pow(.5+.5*cos(6.2831853*(x-center)),sharpness);}
// Cool blue to peach through violet and rose, then back through periwinkle.
vec3 spectrum(float x) {
  float t = fract(x);
  vec3 ice = vec3(.14,.86,1.);
  vec3 c = mix(ice, vec3(.16,.37,1.), smoothstep(.0,.17,t));
  c = mix(c,vec3(.59,.26,1.),smoothstep(.15,.32,t));
  c = mix(c,vec3(1.,.21,.69),smoothstep(.30,.48,t));
  c = mix(c,vec3(1.,.57,.27),smoothstep(.46,.62,t));
  c = mix(c,vec3(1.,.38,.63),smoothstep(.61,.73,t));
  c = mix(c,vec3(.43,.48,1.),smoothstep(.72,.87,t));
  return mix(c,ice,smoothstep(.85,1.,t));
}

void main(){
 vec2 p=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y)/resolution*size,halfSize=size*.5;
 if(progress>=0.){
   float nx=abs(p.x-halfSize.x)/halfSize.x,dist=nx*nx*(3.-2.*nx);
   float local=sm(((progress-.16)/.84-.06*dist)/.94),gap=(halfSize.y+4.)*local;
   float breath=sin(3.14159265*local)*sin(3.14159265*dist)*min(5.,size.y*.008);
   float dd=abs(p.y-halfSize.y)-gap-(p.y<halfSize.y?breath:-breath*.45);
   float extent=halfSize.x+20.;
   float radiate=sm(progress/.16),fade=1.-sm((progress-.78)/.22);
   float core=1.-smoothstep(.45,1.15,abs(dd));
   float halo=exp(-pow(abs(dd)/mix(1.,18.,radiate),1.5))*radiate*.88;
   float film=max(core,halo)*(1.-sm((abs(p.x-halfSize.x)-extent+20.)/20.));
   gl_FragColor=vec4(1.,1.,1.,film*fade);
   return;
 }
 float perimeter=2.*(size.x+size.y);
 float shortSide=min(size.x,size.y);
 float radius=clamp(shortSide*.052,18.,50.);
 vec2 d=abs(p-halfSize)-halfSize+radius;
 float roundDepth=radius-length(max(d,0.))-min(max(d.x,d.y),0.);
 float depth=mix(min(min(p.x,size.x-p.x),min(p.y,size.y-p.y)),max(0.,roundDepth),.68);
 // The interior is transparent during steady flow. Skip spectral work there.
 if (depth>shortSide*.19+36. && (forming<0. || abs(p.x-halfSize.x)>3.) && (returning<0. || abs(p.y-halfSize.y)>58.)) {
   gl_FragColor=vec4(0.);
   return;
 }
 // Radial projection keeps the perimeter coordinate continuous across corner bisectors.
 vec2 q=p-halfSize,n=q/halfSize;
 vec2 rim=halfSize+q/max(.0001,max(abs(n.x),abs(n.y)));
 float s;
 if(abs(n.y)>=abs(n.x)){
   s=n.y<0.?(halfSize.x-rim.x)/perimeter:(halfSize.x+size.y+rim.x)/perimeter;
 }else{
   s=n.x<0.?(halfSize.x+rim.y)/perimeter:(halfSize.x+size.y+size.x+size.y-rim.y)/perimeter;
 }
 // A pair of fronts travels in both directions from the ends of the seam.
 float head=-orbit, head2=head+.5, collect=0., edgeAmount=amount;
 float seamFeed=0., wake=1., front=0.;
 if(forming>=0.) {
   float wrap=smoothstep(0.,.93,forming);
   float distanceAlong=abs(fract(s*2.+.5)-.5)*.5;
   float age=.25*wrap-distanceAlong+.048*sm((forming-.76)/.24);
   float tip=age*perimeter;
   float merge=1.-smoothstep(.78,1.,wrap);
   edgeAmount=.96*smoothstep(-6.,14.,tip)*smoothstep(0.,.13,forming);
   wake=smoothstep(0.,.042,age)*smoothstep(0.,.37,forming);
   front=merge*exp(-abs(tip)/max(17.,shortSide*.046));
   float seam=abs(p.x-halfSize.x);
   float consumed=halfSize.y*sm(forming/.42);
   seamFeed=(1.-smoothstep(.25,1.35,seam))*
     smoothstep(-8.,2.,abs(p.y-halfSize.y)-consumed)*(1.-sm(forming/.42));
 }
 if(returning>=0.) {
   collect=sm(returning/.63);
   edgeAmount*=1.-sm((returning-.24)/.58);
 }

 // Wave crests carry a narrow luminous lip, with a slower, deeper wash behind it.
 float drift=.012*sin(tau*3.*s+time*.87)+.008*sin(tau*5.*s-time*.62);
 float u=s+drift*(1.-collect);
 float crest=pulse(u,head,13.)+.84*pulse(u,head2,9.);
 // Fade into the side seams locally so no peak reverses or races around the rim.
 crest=mix(crest,pulse(s,.25,29.)+pulse(s,.75,29.),collect);
 float wave=.5+.5*sin(tau*(4.*u+3.*orbit)+.6*sin(time*1.72));
 float energy=.08+.78*crest+.31*wave+.46*front+.32*impulse;
 float width=(6.+shortSide*.035)*(.51+energy)*(1.+response*.13);
 float z=depth/width;
 float body=exp(-z*z*1.45);
 float haze=exp(-z*.95);
 float lip=exp(-depth/(1.5+energy*3.));
 float hue=2.*(s+orbit)+.047*sin(tau*(3.*s+orbit)+time*.41)
          +.024*sin(tau*(5.*s+2.*orbit)-time*.47);
 float tone=hue+.13*z+.035*wave;
 vec3 color=spectrum(tone);
 // Map cool peaks to violet, pink to coral and peach to honey when a match arrives.
 vec3 sunrise=mix(vec3(.48,.36,1.),vec3(1.,.28,.61),smoothstep(.03,.46,fract(tone)));
 sunrise=mix(sunrise,vec3(1.,.78,.32),smoothstep(.4,.62,fract(tone)));
 sunrise=mix(sunrise,vec3(.48,.36,1.),smoothstep(.67,1.,fract(tone)));
 color=mix(color,sunrise,response);
 color=mix(color,vec3(1.,.19,.22),failure*.91);
 float light=lip*(.27+.48*crest)+.23*front+.08*impulse;
 light*=smoothstep(-radius*.46,0.,roundDepth);
 color=mix(color,vec3(1.),clamp(light+1.-wake,0.,1.));
 float intensity=lip*.28+body*.42+haze*.40;
 float alpha=mix(exp(-depth/2.8),intensity,wake)*edgeAmount*(1.-smoothstep(2.5,3.6,z));
 if(seamFeed>alpha){alpha=seamFeed;color=vec3(1.);}
 if(returning>=0.){
   float reach=smoothstep(.22,.94,returning),left=halfSize.x*reach,right=size.x-left;
   float tip=1.-sm((min(p.x-left,right-p.x))/8.);
   float rise=sm((returning-.30)/.14),settle=sm((returning-.64)/.36);
   float dy=abs(p.y-halfSize.y),line=1.-smoothstep(.45,1.15,dy);
   float haze=exp(-pow(dy/mix(17.,1.,settle),1.5))*(1.-settle);
   float beam=max(line,haze*.86)*tip*rise;
   float handoff=sm((returning-.46)/.48);
   alpha=mix(alpha,max(alpha*(1.-handoff),beam),handoff);
   color=mix(color,vec3(1.),handoff);
 }
 gl_FragColor=vec4(color,clamp(alpha,0.,1.));
}
