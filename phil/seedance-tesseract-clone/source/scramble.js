const CL='abcdefghjkmnpqrstuvwxyz',CU='ABCDEFGHJKMNPQRSTUVWXYZ0123456789',TH=[18,33,46,57,66,73,80,87,94];
function gch(c,i,k){
  if(c>='a'&&c<='z'){const u=i+2*k;let w=0;for(const t of TH)if(u>=t)w++;return CL[(3+7*k+17*i+14*i*k+9*w)%23]}
  return CU[(10+7*i+3*i*k)%33];
}
/* cfg=[startFrame, chars per frame, resolve lag in frames]; letters tick 20×/s; spaces and punctuation stay put */
function scr(text,f,cfg){
  const j=f-cfg[0];if(j<0)return '';
  const n=text.length,L=Math.min(n,Math.floor(j*cfg[1]+1e-9)+1),R=j>=cfg[2]?Math.min(n,Math.floor((j-cfg[2])*cfg[1]+1e-9)+1):0,k=Math.floor(j/1.5+1e-9);
  let o='';for(let i=0;i<L;i++){const c=text[i];o+=(i<R||!/[A-Za-z0-9]/.test(c))?c:gch(c,i,k)}
  return o;
}
/* override table: [[frame,string],...] held until the next entry */
function ovr(t,f){let s='';for(const [a,b] of t){if(f>=a)s=b;else break}return s}
function tab(t,j){if(j<0)return 0;if(j>=t.length-1)return t[t.length-1];const a=Math.floor(j);return t[a]+(t[a+1]-t[a])*(j-a)}
const ex=x=>x<=0?0:x>=1?1:1-Math.pow(2,-10*x);
