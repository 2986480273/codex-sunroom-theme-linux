function wings(canvas,art,s,left,top,key){
 const g=canvas.getContext('2d');
 // Batch the two narrow edges into one read. The animated canvas stays on
 // its normal drawing path, even while the window is being resized.
 const strip=document.createElement('canvas');
 strip.width=7;strip.height=art.height;
 const sample=strip.getContext('2d',{willReadFrequently:true});
 sample.drawImage(art,1,0,4,art.height,0,0,4,art.height);
 sample.drawImage(art,1118,0,3,art.height,4,0,3,art.height);
 const pixels=sample.getImageData(0,0,strip.width,strip.height).data;
 const L=Math.floor(-left/s)-4,R=Math.ceil((canvas.clientWidth-left)/s)+4;
 const night=key==='night',dusk=key==='sunset',sun=night?'#ccdfff':dusk?'#ffe0ac':'#fffaf0';
 const rgb=(x,y)=>{
  const base=(y*strip.width+(x===1118?4:x-1))*4,diagonal=(strip.width+1)*4;
  return '#'+[base,base+1,base+2].map(i=>Math.round((pixels[i]+pixels[i+diagonal]+pixels[i+2*diagonal])/3).toString(16).padStart(2,'0')).join('');
 };
 const grad=(x,y,X,Y,...colors)=>{let v=g.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c));return v};
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const path=(d,c,b,w=1)=>{let p=new Path2D(d);if(c){g.fillStyle=c;g.fill(p)}if(b){g.lineWidth=w;g.strokeStyle=b;g.stroke(p)}};
 const oval=(x,y,w,h,c,rot=0)=>{g.beginPath();g.ellipse(x,y,w,h,rot,0,7);g.fillStyle=c;g.fill()};
 const ink=night?'#323966':'#9084b6',gold=night?'#e8d6b3':'#ca9e69';
 const shine=(x,y,r)=>{g.save();g.translate(x,y);g.scale(r,r);path('M0 -1Q.05 -.08 .68 0Q.05 .08 0 1Q-.05 .08 -.68 0Q-.05 -.08 0 -1',sun);g.restore()};
 g.scale(canvas.width/canvas.clientWidth,canvas.height/canvas.clientHeight);
 g.translate(left,top);g.scale(s,s);
 for(const leftSide of [true,false]){
  g.save();
  const x=leftSide?L:1096,w=leftSide?28-L:R-1096;
  g.beginPath();g.rect(x,0,w,1402);g.clip();
  const edge=leftSide?1:1118;
  const wall=grad(0,0,0,1402,...[4,239,476,690,929,1100,1399].map(y=>rgb(edge,y)));
  rect(x,0,w,1402,wall);
  rect(x,0,w,1402,grad(x,0,x+w,0,...(leftSide?[ink+'54',ink+'00']:[ink+'00',ink+'48'])));
  // Recess, light falling through the open sash and a continuous stone sill.
  if(!leftSide){
   rect(1114,0,27,805,grad(1114,0,1141,0,ink+'88',ink+'27',sun+'24'));
   rect(1142,0,2,805,sun+'47');
   path('M1145 373L1670 97V237L1145 499Z M1145 537L1670 266V555L1145 758Z',grad(1145,0,1460,0,sun+'37',sun+'04'));
   path('M1144 370L1530 168M1144 535L1530 334',null,sun+'47',2);
  }
  const sill=leftSide?792:807;
  rect(x,sill,w,108,grad(0,sill,0,900,rgb(edge,815),rgb(edge,823),rgb(edge,840),rgb(edge,855),rgb(edge,897)));
  rect(x,829,w,20,grad(0,829,0,849,rgb(edge,831),rgb(edge,846)));
  rect(x,849,w,2,sun+'59');rect(x,900,w,14,rgb(edge,905));rect(x,914,w,4,ink+'28');
  rect(x,918,w,485,grad(0,918,0,1350,rgb(edge,921),rgb(edge,944),rgb(edge,954)));
  if(night&&leftSide)rect(x,515,w,887,grad(x,0,22,0,'#414a89b0','#494c8755','#494c8700'));
  for(let j=0;j<8;j++){
   const X=x+((j*.619+.13)%1)*w;
   oval(X,869+j%3*55,5+j%4*2,18+j%5*3,sun+(night?'14':'8c'),.54);
  }
  if(leftSide){
   // Sheer folds, layered in front of the sill, taper towards the original drape.
   for(let i=0;i<Math.ceil(-L/97)+2;i++){
    g.save();g.translate(65-i*97,0);
    const d='M-137 -20H70C-6 208 27 328 -60 558Q-91 696 -195 864Q-228 841 -267 851Q-297 856 -333 856C-210 616 -145 238 -137 -20Z';
    path(d,grad(-148,530,10,570,ink+'25',rgb(1,114),rgb(2,362),rgb(1,316),rgb(2,148)),ink+'4d',1.2);
    path('M39 0C-24 247 16 290 -105 585Q-38 298 -50 230Z',sun+'36');
    path('M-204 842C-114 687 -85 542 -56 449Q-124 748 -192 857Z',sun+'49');
    path('M-199 853C-90 656 -58 431 -47 335M-223 840Q-122 667 -114 548',null,sun+'65',1.5);
    g.restore();
   }
   path('M-495 651C-282 641 -104 554 28 428L28 488Q-170 641 -495 693Z',sun+'26',sun+'66');
   path('M-501 661Q-191 647 27 447',null,ink+'46',1.3);
   for(let j=0;j<10;j++){
    let t=j/11,X=27-436*t-92*t*t,Y=447+400*t-186*t*t;
    oval(X,Y-8,4,11,ink+'42',.04);oval(X-12,Y+4,3.5,10,ink+'55',1.31);oval(X,Y-8,1,9,sun+'85');
   }
   for(let i=0;i<19;i++)oval(-26-(i*117%370),93+(i*191%510),5+i%6,13+i%14,sun+(night?'18':'60'),.58);
  }else{
   // Brass mobile with a faceted pendant.
   g.save();g.translate(1227,0);g.lineWidth=1;
   path('M0 0V421 M-49 250V350 M49 250V312',null,gold+'ca',1.25);
   path('M-55 253Q0 222 55 253',null,gold,2);
   for(const [X,Y,r] of [[0,232,5],[-49,250,3],[49,250,3],[0,372,4],[0,397,2],[-49,315,2],[49,287,2]]){
    oval(X,Y,r,r,gold);oval(X-1,Y-1,r*.54,r*.54,sun);
   }
   for(const [X,Y,r] of [[-49,354,12],[49,317,9],[0,305,30]]){
    g.save();g.translate(X,Y);g.scale(r,r);
    path('M0 -1L.23 -.22L.83 0L.23 .22L0 1L-.23 .22L-.83 0L-.23 -.22Z',sun+'c0',gold,1.45/r);
    path('M0 -1L.23 -.22L0 0L-.83 0L-.23 .22L0 1Z',gold+'95');g.restore();
   }
   path('M0 411L12 437L0 464L-12 437Z',grad(-12,411,12,452,'#eafaff','#aaa9ed','#b0cef8'),ink,1);
   path('M0 411L4 440L0 464L-7 435Z M-12 437L4 440L12 437L0 433Z','#ffffffa0');
   shine(-6,429,10);g.restore();
   // Clothbound books with gilt tooling and a ribbon marker.
   oval(1250,839,111,8,ink+'4a');
   for(const [X,Y,W,H,c] of [[1162,808,170,29,night?'#454b80':'#9396cb'],[1180,782,146,24,night?'#826d85':'#d8acb2']]){
    g.save();g.translate(X,Y);
    path('M0 0L-22 -10H'+(W-23)+'L'+W+' 0Z',grad(0,-10,0,0,c,sun+'9a'),ink,1);
    path('M0 0L-22 -10V'+(H-10)+'L0 '+H+'Z',grad(-20,0,1,0,ink,c,ink),ink,1);
    for(let j=4;j<H-2;j+=3)path('M-20 '+(j-9)+'L-2 '+(j-1),null,sun+'64',.9);
    g.fillStyle=grad(0,0,0,H,c,sun+'48',c,c);g.beginPath();g.roundRect(0,0,W,H,5);g.fill();g.strokeStyle=ink;g.stroke();
    for(let i of [11,15,W-15,W-11])rect(i,1,1,H-2,sun+'ce');
    rect(28,H/2,W-56,1,gold);rect(W/2-14,3,28,H-6,c);shine(W/2,H/2,8);
    g.restore();
   }
   path('M1200 806H1213Q1216 844 1198 873L1194 861L1184 865Q1202 842 1200 806Z',grad(1195,809,1209,860,'#706aaa','#b9b4e0','#797aba'),ink,.8);
  }
  for(let i=0;i<22;i++)shine(x+(137*i+57)%Math.max(1,w),57+i*119%703,1+i%6);
  g.restore();
 }
}

