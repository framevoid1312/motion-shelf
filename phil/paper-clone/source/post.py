# bundle fonts into the project and register Archivo as a real variable web font
import shutil,re
from pathlib import Path
from fonts_css import css,FD,FACES
R=Path('work/rebuild'); (R/'assets/fonts').mkdir(parents=True,exist_ok=True)
for _,f,_ in FACES: shutil.copy2(FD/f,R/'assets/fonts'/f)
p=R/'index.html'; s=p.read_text()
s=s.replace('<style>','<style>'+css('assets/fonts/')+'\n',1)
p.write_text(s); print('fonts bundled')
