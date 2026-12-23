/* Segon lector de codis de barres, propi, per a imatges desenfocades (el primer és escaner.js).
   Tot passa dins del dispositiu. Com que un ISBN sempre comença per 978 o 979, en coneixem una part
   abans de llegir-lo: la fem servir per alinear-nos-hi i comparem cada xifra amb com es veuria de borrosa. */
var BORROS=(function(){
  var L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  var PAR='LGGLGL',SM=4,SIG=[.35,.6,.85,1.1];
  function inv(s){return s.replace(/./g,function(c){return c==='1'?'0':'1'})}
  function rev(s){return s.split('').reverse().join('')}
  var R=L.map(inv),G=R.map(rev);
  function blur(bits,sig){
    /* valor de cada mostra (SM per mòdul); fora dels extrems es repeteix el primer i l'últim mòdul */
    var n=bits.length*SM,o=new Float32Array(n),rad=Math.ceil(3*sig*SM),w=[],s=0,i,j;
    for(j=-rad;j<=rad;j++){var e=Math.exp(-j*j/(2*sig*sig*SM*SM));w.push(e);s+=e}
    for(i=0;i<n;i++){var v=0;for(j=-rad;j<=rad;j++){var m=Math.floor((i+j)/SM);v+=w[j+rad]*(bits[Math.max(0,Math.min(bits.length-1,m))]==='1'?0:1)}o[i]=v/s}
    return o;
  }
  function norm(a){var n=a.length,m=0,s=0,i,o=new Float32Array(n);for(i=0;i<n;i++)m+=a[i];m/=n;for(i=0;i<n;i++)s+=(a[i]-m)*(a[i]-m);s=Math.sqrt(s)||1;for(i=0;i<n;i++)o[i]=(a[i]-m)/s;return o}
  function dot(a,b){var s=0;for(var i=0;i<a.length;i++)s+=a[i]*b[i];return s}
  /* plantilles: xifra amb un mòdul de context a cada banda (sempre conegut) */
  var T=SIG.map(function(sg){
    function set(C,a,b){return C.map(function(c){return norm(blur(a+a+a+c+b+b+b,sg).slice(2*SM,11*SM))})}
    return {L:set(L,'1','0'),G:set(G,'1','0'),R:set(R,'0','1'),
      ini:norm(blur('00000'+'101'+L[7],sg)),mig:norm(blur('1'+'01010'+'1',sg)),fi:norm(blur('0'+'101'+'00000',sg))};
  });
  function sample(p,x0,m,from,n){var o=new Float32Array(n*SM);for(var i=0;i<o.length;i++){var x=x0+(from+(i+.5)/SM)*m-.5,k=Math.floor(x),f=x-k;o[i]=(p[k<0?0:k>=p.length?p.length-1:k])*(1-f)+(p[k+1<0?0:k+1>=p.length?p.length-1:k+1])*f}return o}
  function edges(p){
    var n=p.length,d=new Float32Array(n),mx=0,i,e=[];
    for(i=1;i<n-1;i++){d[i]=p[i+1]-p[i-1];mx=Math.max(mx,Math.abs(d[i]))}
    var th=Math.max(4,mx*.07);
    for(i=2;i<n-2;i++){var a=Math.abs(d[i]);if(a>th&&a>=Math.abs(d[i-1])&&a>Math.abs(d[i+1])&&(!e.length||d[i]*e[e.length-1].s<0||i-e[e.length-1].x>2))e.push({x:i+.5,s:d[i]})}
    return e;
  }
  function spans(e){
    var out=[];
    for(var i=0;i<e.length;i++){
      if(e[i].s>=0)continue;
      for(var j=i+43;j<Math.min(e.length,i+68);j++){
        if(e[j].s<=0)continue;
        var m=(e[j].x-e[i].x)/95;if(m<1.2)continue;
        if(i&&e[i].x-e[i-1].x<5*m)continue;
        if(j<e.length-1&&e[j+1].x-e[j].x<5*m)continue;
        out.push([e[i].x,e[j].x]);
      }
    }
    return out.slice(0,4);
  }
  function check(c){var s=0;for(var i=0;i<13;i++)s+=(+c[i])*(i%2?3:1);return s%10===0}
  function bitsOf(c){var b='00000101';for(var i=1;i<7;i++)b+=(PAR[i-1]==='L'?L:G)[+c[i]];b+='01010';for(i=7;i<13;i++)b+=R[+c[i]];return b+'10100000'}
  function read(p,a,b){
    var best=null,m0=(b-a)/95;
    for(var da=-4;da<=4;da++)for(var db=-4;db<=4;db++){
      var x0=a+da*.25*m0,m=(b+db*.25*m0-x0)/95;
      var A=sample(p,x0,m,-5,15),B=sample(p,x0,m,44,7),C=sample(p,x0,m,91,9);
      for(var s=0;s<SIG.length;s++){var q=dot(norm(A),T[s].ini)*2+dot(norm(B),T[s].mig)+dot(norm(C),T[s].fi);if(!best||q>best.q)best={q:q,x0:x0,m:m,s:s}}
    }
    if(!best||best.q<3.2)return null;
    var code='9',minGap=1;
    for(var i=0;i<12;i++){
      var from=i<6?3+7*i:50+7*(i-6),t=T[best.s][i<6?PAR[i]:'R'],sc=new Array(10).fill(-1);
      for(var sh=-1;sh<=1;sh++){var w=norm(sample(p,best.x0+sh*.2*best.m,best.m,from-1,9));for(var d=0;d<10;d++)sc[d]=Math.max(sc[d],dot(w,t[d]))}
      if(i===0){code+='7';if(sc[7]<.8)return null;continue}
      var k=-1,k2=-1;for(d=0;d<10;d++){if(i===1&&d<8)continue;if(k<0||sc[d]>sc[k]){k2=k;k=d}else if(k2<0||sc[d]>sc[k2])k2=d}
      if(sc[k]<.8)return null;
      minGap=Math.min(minGap,sc[k]-sc[k2]);code+=k;
    }
    if(!check(code)||minGap<.01)return null;
    var full=dot(norm(sample(p,best.x0,best.m,-5,105)),norm(blur(bitsOf(code),SIG[best.s])));
    return full>.88?code:null;
  }
  function shrink(p,f){if(f===1)return p;var n=Math.floor(p.length/f),o=new Float32Array(n);for(var i=0;i<n;i++){var s=0;for(var j=0;j<f;j++)s+=p[i*f+j];o[i]=s/f}return o}
  /* Torna l'ISBN només si surt igual en tres línies i gairebé cap altra no el contradiu. */
  function decode(g,w,h){
    var N=20,H=Math.max(2,Math.round(w/300)),votes={},top=null,tot=0,fs=[Math.max(1,Math.round(w/640)),Math.max(1,Math.round(w/360)),Math.max(1,Math.round(w/200))];
    fs=fs.filter(function(f,i){return fs.indexOf(f)===i});
    for(var r=1;r<N;r++){
      var y=Math.round(h*r/N),p=new Float32Array(w),x,k,c=null;
      if(y<H||y>=h-H)continue;
      for(k=-H;k<=H;k++)for(x=0,b=(y+k)*w;x<w;x++)p[x]+=g[b+x]/(2*H+1);
      for(var i=0;i<fs.length&&!c;i++){
        var q=shrink(p,fs[i]),b;
        for(var f=0;f<2&&!c;f++){
          if(f)q=q.slice().reverse();
          var sp=spans(edges(q));
          for(k=0;k<sp.length&&!c;k++)c=read(q,sp[k][0],sp[k][1]);
        }
      }
      if(c){tot++;votes[c]=(votes[c]||0)+1;if(!top||votes[c]>votes[top])top=c;if(votes[top]>=4&&votes[top]===tot)return top}
    }
    return top&&votes[top]>=3&&votes[top]>=tot*.7?top:null;
  }
  return {decode:decode};
})();
