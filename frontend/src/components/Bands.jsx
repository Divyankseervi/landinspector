import {useState,useRef} from 'react'
export default function Bands({download}){
 const [mode,toggle]=useState(true),[result,set]=useState(null),[err,msg]=useState(''),[busy,wait]=useState(false)
 const canvas=useRef(null)
 async function calculate(e){
 e.preventDefault()
 const form=new FormData(e.target),images=[]
 wait(true);set(null);msg('')
 try{
 for(const k of ['one','two']){
 const f=form.get(k)
 if(f.size>20000000)throw Error('Each file must be under 20 MB.')
 const im=await createImageBitmap(f)
 images.push(im)
 if(im.width*im.height>16000000)throw Error('Use images under 16 megapixels.')
 }
 const [x,y]=images
 if(x.width!==y.width||x.height!==y.height)throw Error('Both images must have matching dimensions.')
 const c=canvas.current,ctx=c.getContext('2d',{willReadFrequently:true})
 c.width=x.width;c.height=x.height
 const [a,b]=images.map(i=>{ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(i,0,0);return ctx.getImageData(0,0,c.width,c.height).data})
 const out=ctx.createImageData(c.width,c.height)
 let count=0,sum=0,flagged=0,red=0,green=0,blue=0
 for(let i=0;i<a.length;i+=4){
 if(!a[i+3]||!b[i+3]||(mode&&a[i]+b[i]===0))continue
 const v=mode?(b[i]-a[i])/(b[i]+a[i]):(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/765
 const flag=v>(mode?.4:.2)
 red+=b[i];green+=b[i+1];blue+=b[i+2];sum+=v;count++;if(flag)flagged++
 out.data.set(mode?(flag?[11,112,72,255]:v>0?[195,202,105,255]:[171,115,79,255]):flag?[255,126,60,255]:[43,63,67,255],i)
 }
 if(!count)throw Error('No valid overlapping pixels.')
 ctx.putImageData(out,0,0)
 const guess=green>red&&green>blue?'Agriculture / forest':blue>green&&blue>red?'Water':Math.min(red,green,blue)/count>120?'Urban':'Barren land'
 set({colourEstimate:mode?null:guess,method:mode?'NDVI':'Mean absolute RGB difference',validPixels:count,mean:sum/count,threshold:mode?.4:.2,abovePercent:100*flagged/count,files:[form.get('one').name,form.get('two').name]})
 }catch(e){msg(e.name==='InvalidStateError'?'Choose two valid images.':e.message)}finally{images.forEach(i=>i.close());wait(false)}
 }
 return <div className="ctx"><section><div className="cbar">{['NDVI overlay','Change detection'].map((x,i)=><button key={i} disabled={busy} aria-pressed={mode===!i} onClick={()=>{toggle(!i);set(null);msg('')}}>{x}</button>)}</div>
 <p>{mode?'Use aligned 8-bit grayscale PNG bands with the same reflectance scale and zero offset. NDVI = (near infrared − red) / (near infrared + red). Uses the red channel of each file. Ordinary colour photographs cannot supply these bands.':'Compare two aligned views of the same area. Orange marks pixels with an average channel difference above 20%. Lighting, seasons and camera movement can also cause differences.'} Files stay on your device.</p>
 <form key={String(mode)} onChange={()=>set(null)} onSubmit={calculate}><div className="cbar">{(mode?['Red band','Near infrared band']:['Earlier image','Later image']).map((x,i)=><label key={x}>{x}<input name={i?'two':'one'} type="file" accept={mode?'image/png':'image/png,image/jpeg'} required disabled={busy}/></label>)}<button className="go" disabled={busy}>Calculate</button></div></form>
 <p role="status">{err}</p>
 {result&&<><h2>{result.mean.toFixed(3)} mean · {result.abovePercent.toFixed(1)}% above {result.threshold}</h2><p>{result.validPixels.toLocaleString()} valid pixels · {mode?'Green above 0.4, yellow above zero through 0.4, brown at or below zero. A vegetation signal cannot determine soil quality or permitted use.':'Orange indicates change, charcoal indicates little difference.'}</p></>}
 {result?.colourEstimate&&<p>First-version classification · {result.colourEstimate}. This uses the dominant colour in the later image and can misclassify shadows or seasonal vegetation.</p>}<canvas hidden={!result} ref={canvas}/>
 {result&&<><button onClick={()=>download('image-analysis.json',result)}>Export metrics</button><button onClick={()=>{const a=document.createElement('a');a.download='overlay.png';a.href=canvas.current.toDataURL();a.click()}}>Save overlay</button></>}</section></div>
}
