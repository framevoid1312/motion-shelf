// Strict mock of the AE ExtendScript object model used by mc_ae.py output.
const fs=require('fs'); let stats={layers:0,keys:0,textKeys:0,errors:[]};
const PVT={OneD:1,TwoD:2,ThreeD:3,TwoD_SPATIAL:4,ThreeD_SPATIAL:5,COLOR:6,SHAPE:7,TEXT_DOCUMENT:8,NO_VALUE:9};
global.PropertyValueType=PVT;
global.KeyframeInterpolationType={LINEAR:6612,BEZIER:6613,HOLD:6614};
global.ParagraphJustification={LEFT_JUSTIFY:7413,CENTER_JUSTIFY:7415};
global.KeyframeEase=function(s,i){ if(!(i>=0.1&&i<=100)) throw Error('influence out of range '+i); this.speed=s;this.influence=i;};
global.Shape=function(){this.vertices=[];this.closed=false;};
global.ImportOptions=function(f){this.file=f;};
global.alert=m=>console.log('ALERT:',m);
global.$={fileName:'/x/Paper_rebuild.jsx'};
global.File=function(p){ if(!(this instanceof File)) return new File(p); this.fsName=p; this.path=p; this.exists=fs.existsSync(p.replace(/^\/x/,process.argv[3]||'.')); this.parent={fsName:'/x'};};
function Prop(name,type,dims){ this.name=name; this.propertyValueType=type; this.keys=[]; this.val=null; this.children={};
  this.numKeys=0; this._dims=dims; }
Prop.prototype.property=function(n){ const c=this.children[n]; if(!c) throw Error('no property '+n+' under '+this.name); return c; };
Prop.prototype.addProperty=function(n){ const f=FACT[n]; if(!f) throw Error('cannot add '+n+' to '+this.name); const p=f(); this.children[n+'#'+Math.random()]=p; this.children[n]=p; return p; };
Prop.prototype.setValue=function(v){ check(this,v); this.val=v; };
Prop.prototype.setValueAtTime=function(t,v){ if(typeof t!=='number'||isNaN(t)) throw Error('bad time'); check(this,v); this.keys.push(t); this.numKeys=this.keys.length; stats.keys++; if(this.propertyValueType===PVT.TEXT_DOCUMENT) stats.textKeys++; };
Prop.prototype.setInterpolationTypeAtKey=function(k,a,b){ if(k<1||k>this.numKeys) throw Error('key index '+k+' of '+this.numKeys+' on '+this.name); };
Prop.prototype.keyInInterpolationType=function(k){ if(k<1||k>this.numKeys) throw Error('key idx'); return 6612; };
Prop.prototype.keyOutInterpolationType=Prop.prototype.keyInInterpolationType;
Prop.prototype.keyInTemporalEase=function(k){ return new Array(this._dims).fill(0).map(()=>new KeyframeEase(0,33)); };
Prop.prototype.keyOutTemporalEase=Prop.prototype.keyInTemporalEase;
Prop.prototype.setTemporalEaseAtKey=function(k,i,o){ if(i.length!==this._dims||o.length!==this._dims) throw Error('ease dims '+i.length+'/'+o.length+' expected '+this._dims+' on '+this.name); };
function check(p,v){ const t=p.propertyValueType;
  if(t===PVT.TwoD||t===PVT.TwoD_SPATIAL){ if(!Array.isArray(v)||v.length<2||v.some(x=>typeof x!=='number'||!isFinite(x))) throw Error('bad 2D value on '+p.name+': '+JSON.stringify(v)); }
  if(t===PVT.ThreeD){ if(!Array.isArray(v)||v.length<2||v.some(x=>!isFinite(x))) throw Error('bad scale '+JSON.stringify(v)); }
  if(t===PVT.OneD && (typeof v!=='number'||!isFinite(v))) throw Error('bad 1D on '+p.name+': '+v);
  if(t===PVT.COLOR && (!Array.isArray(v)||v.length<3||v.some(x=>x<0||x>1))) throw Error('bad colour '+JSON.stringify(v));
  if(t===PVT.SHAPE && (!(v instanceof Shape)||v.vertices.length<2)) throw Error('bad shape');
  if(t===PVT.TEXT_DOCUMENT){ if(!(v instanceof TD)) throw Error('not a TextDocument'); if(typeof v.font!=='string'||!(v.fontSize>0)) throw Error('bad doc font/size'); }
}
function TD(t){ this.text=t; this.font='ArialMT'; this.fontSize=36; }
const P=(n,t,d)=>new Prop(n,t,d);
const FACT={
 'ADBE Vector Group':()=>{const g=P('Vector Group',PVT.NO_VALUE); g.children['ADBE Vectors Group']=P('Contents',PVT.NO_VALUE); g.children['ADBE Vectors Group'].addProperty=Prop.prototype.addProperty; return g;},
 'ADBE Vector Shape - Rect':()=>{const r=P('Rect',PVT.NO_VALUE); r.children['ADBE Vector Rect Size']=P('Size',PVT.TwoD,2); r.children['ADBE Vector Rect Position']=P('RPos',PVT.TwoD_SPATIAL,1); r.children['ADBE Vector Rect Roundness']=P('Round',PVT.OneD,1); return r;},
 'ADBE Vector Shape - Ellipse':()=>{const r=P('Ell',PVT.NO_VALUE); r.children['ADBE Vector Ellipse Size']=P('ESize',PVT.TwoD,2); r.children['ADBE Vector Ellipse Position']=P('EPos',PVT.TwoD_SPATIAL,1); return r;},
 'ADBE Vector Shape - Group':()=>{const r=P('Path',PVT.NO_VALUE); r.children['ADBE Vector Shape']=P('Shape',PVT.SHAPE,1); return r;},
 'ADBE Vector Graphic - Fill':()=>{const r=P('Fill',PVT.NO_VALUE); r.children['ADBE Vector Fill Color']=P('FColor',PVT.COLOR,1); return r;},
 'ADBE Vector Graphic - Stroke':()=>{const r=P('Stroke',PVT.NO_VALUE); r.children['ADBE Vector Stroke Color']=P('SColor',PVT.COLOR,1); r.children['ADBE Vector Stroke Width']=P('SW',PVT.OneD,1); return r;},
};
function Layer(comp,kind){ stats.layers++; this.kind=kind; this.comp=comp; this._in=0; this._out=comp.duration; this.enabled=true; this.parent=null;
  const tr=P('Transform',PVT.NO_VALUE);
  tr.children['ADBE Anchor Point']=P('Anchor',PVT.TwoD_SPATIAL,1); tr.children['ADBE Position']=P('Position',PVT.TwoD_SPATIAL,1);
  tr.children['ADBE Scale']=P('Scale',PVT.ThreeD,3); tr.children['ADBE Opacity']=P('Opacity',PVT.OneD,1); tr.children['ADBE Rotate Z']=P('Rotation',PVT.OneD,1);
  this.props={'ADBE Transform Group':tr};
  if(kind==='shape'){ const r=P('Contents',PVT.NO_VALUE); this.props['ADBE Root Vectors Group']=r; }
  if(kind==='text'){ const tp=P('Text',PVT.NO_VALUE); const st=P('Source Text',PVT.TEXT_DOCUMENT,1); Object.defineProperty(st,'value',{get:()=>new TD('x')}); tp.children['ADBE Text Document']=st; this.props['ADBE Text Properties']=tp; }
}
Layer.prototype.property=function(n){ const p=this.props[n]; if(!p) throw Error('layer has no '+n); return p; };
Object.defineProperty(Layer.prototype,'inPoint',{get(){return this._in;},set(v){ if(!(v>=0)||v>=this._out) throw Error('inPoint '+v+' >= outPoint '+this._out+' ('+this.name+')'); this._in=v; }});
Object.defineProperty(Layer.prototype,'outPoint',{get(){return this._out;},set(v){ if(!(v>this._in)) throw Error('outPoint '+v+' <= inPoint '+this._in+' ('+this.name+')'); this._out=v; }});
Layer.prototype.moveToEnd=function(){};
function Comp(n,w,h,pa,d,f){ if(!(w>=4&&h>=4&&d>0&&f>0)) throw Error('bad comp'); this.name=n; this.duration=d; const self=this;
  this.layers={ addNull:()=>new Layer(self,'null'), addText:t=>{ if(typeof t!=='string') throw Error('addText string'); return new Layer(self,'text'); },
   addShape:()=>new Layer(self,'shape'), addSolid:(c,n,w,h,pa,d)=>new Layer(self,'solid'), add:it=>new Layer(self,'av') }; }
global.app={ project:{ items:{ addComp:(...a)=>new Comp(...a) }, importFile:o=>({footage:true}), save:f=>console.log('SAVE',f.path) },
  beginUndoGroup(){}, endUndoGroup(){}, fonts:{ getFontsByPostScriptName:n=>(['ArchivoRoman-Light','PinyonScript-Regular','Anton-Regular'].includes(n)?[{}]:[]) } };
const src=fs.readFileSync(process.argv[2],'utf8');
try{ new Function(src)(); console.log('OK', JSON.stringify(stats)); }catch(e){ console.log('FAIL', e.stack.split('\n').slice(0,4).join('\n')); process.exit(1);} 
