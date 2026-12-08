import sys,asyncio,subprocess,os
from playwright.async_api import async_playwright
FS=os.path.abspath('node_modules/@fontsource')
FACES=f"""
@font-face{{font-family:Outfit;font-weight:600;src:url(file://{FS}/outfit/files/outfit-latin-600-normal.woff2)}}
@font-face{{font-family:Inter;font-weight:400;src:url(file://{FS}/inter/files/inter-latin-400-normal.woff2)}}
@font-face{{font-family:'JetBrains Mono';font-weight:400;src:url(file://{FS}/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2)}}
@font-face{{font-family:'JetBrains Mono';font-weight:500;src:url(file://{FS}/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2)}}
"""
async def page(p,scale=1):
    b=await p.chromium.launch()
    pg=await b.new_page(viewport={'width':640,'height':800},device_scale_factor=float(scale))
    await pg.route('**/fonts.googleapis.com/**',lambda r:r.abort())
    await pg.route('**/fonts.gstatic.com/**',lambda r:r.abort())
    await pg.goto('file://'+os.path.abspath('index.html')+'?render')
    await pg.add_style_tag(content=FACES)
    await pg.evaluate("Promise.all(['600 20px Outfit','400 20px Inter','400 20px \"JetBrains Mono\"','500 20px \"JetBrains Mono\"'].map(f=>document.fonts.load(f)))")
    return b,pg
async def main(mode,arg,out,scale=1):
  async with async_playwright() as p:
    b,pg=await page(p,scale)
    if mode=='shots':
      for t in arg.split(','):
        await pg.evaluate(f'__render({t})'); await pg.screenshot(path=f'{out}/c_{t}.png')
    else:
      n=int(arg)
      ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-c:v','png','-i','-',*(['-vf','scale=640:800:flags=area','-c:v','libx264rgb','-crf','0','-preset','ultrafast'] if out.endswith('.mkv') else ['-c:v','libx264','-pix_fmt','yuv420p','-crf','14','-preset','medium']),out],stdin=subprocess.PIPE)
      for i in range(n):
        await pg.evaluate(f'__render({i}/30)'); ff.stdin.write(await pg.screenshot(type='png'))
      ff.stdin.close();ff.wait()
    await b.close()
if __name__=='__main__': asyncio.run(main(*sys.argv[1:]))
