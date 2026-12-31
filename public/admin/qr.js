/* Local QR Code Model 2, version 8-L, byte encoding, mask 0.
 * Fixed version fits the public SHIELD registry URL. No third-party service. */
(function(global){
"use strict";
function qrMatrix(value){
 const bytes=new TextEncoder().encode(value);if(bytes.length>192)throw Error("QR URL too long");
 const N=49,grid=Array.from({length:N},()=>Array(N).fill(false)),reserved=Array.from({length:N},()=>Array(N).fill(false));
 const set=(x,y,v)=>{if(x>=0&&y>=0&&x<N&&y<N){grid[y][x]=!!v;reserved[y][x]=true;}};
 for(let i=0;i<N;i++){set(6,i,i%2===0);set(i,6,i%2===0);}
 for(const [x,y] of [[3,3],[N-4,3],[3,N-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(x+dx,y+dy,d!==2&&d!==4);}
 for(const x of [6,24,42])for(const y of [6,24,42]){
  if((x===6&&y===6)||(x===42&&y===6)||(x===6&&y===42))continue;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(x+dx,y+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 }
 const bit=(v,i)=>(v>>>i)&1;
 // ECC low = format value 01, mask 000; BCH code and fixed format XOR.
 const fmt=0x77c4;
 for(let i=0;i<=5;i++)set(8,i,bit(fmt,i));set(8,7,bit(fmt,6));set(8,8,bit(fmt,7));set(7,8,bit(fmt,8));
 for(let i=9;i<15;i++)set(14-i,8,bit(fmt,i));
 for(let i=0;i<8;i++)set(N-1-i,8,bit(fmt,i));
 for(let i=8;i<15;i++)set(8,N-15+i,bit(fmt,i));set(8,N-8,true);
 let rem=8;for(let i=0;i<12;i++)rem=(rem<<1)^((rem>>>11)*0x1f25);
 const version=(8<<12)|rem;
 for(let i=0;i<18;i++){const a=N-11+i%3,b=Math.floor(i/3);set(a,b,bit(version,i));set(b,a,bit(version,i));}
 const bits=[],append=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push(bit(v,i));};
 append(4,4);append(bytes.length,8);for(const b of bytes)append(b,8);
 append(0,Math.min(4,194*8-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
 for(let k=0;data.length<194;k++)data.push(k%2===0?0xec:0x11);
 const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);z^=((y>>>i)&1)*x;}return z;};
 const divisor=Array(24).fill(0);divisor[23]=1;
 for(let i=0,root=1;i<24;i++,root=mul(root,2))for(let j=0;j<24;j++)divisor[j]=mul(divisor[j],root)^(j<23?divisor[j+1]:0);
 const rs=block=>{const r=Array(24).fill(0);for(const b of block){const f=b^r.shift();r.push(0);for(let i=0;i<24;i++)r[i]^=mul(divisor[i],f);}return r;};
 const blocks=[data.slice(0,97),data.slice(97)],ecc=blocks.map(rs),words=[];
 for(let i=0;i<97;i++)for(const b of blocks)words.push(b[i]);
 for(let i=0;i<24;i++)for(const b of ecc)words.push(b[i]);
 let index=0,up=true;
 for(let right=N-1;right>=1;right-=2){if(right===6)right=5;for(let v=0;v<N;v++){const y=up?N-1-v:v;for(let j=0;j<2;j++){const x=right-j;if(reserved[y][x])continue;const val=index<words.length*8?bit(words[index>>>3],7-(index&7)):0;grid[y][x]=!!(val^((x+y)%2===0));index++;}}up=!up;}
 if(index!==242*8)throw Error("QR layout invariant");
 return grid;
}
function drawQR(value,canvas){const matrix=qrMatrix(value),scale=5,quiet=4;canvas.width=canvas.height=(matrix.length+quiet*2)*scale;const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#000";matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)ctx.fillRect((x+quiet)*scale,(y+quiet)*scale,scale,scale);}));}
global.shieldQR=qrMatrix;global.drawShieldQR=drawQR;
})(globalThis);
