from pathlib import Path
FD=Path.home()/'.fonts'
FACES=[('Archivo','Archivo[wdth,wght].ttf','normal'),('Archivo','Archivo-Italic[wdth,wght].ttf','italic')]
def css(prefix):
    out=[]
    for fam,f,style in FACES:
        out.append(f"@font-face{{font-family:'{fam}';src:url('{prefix}{f}');font-weight:100 900;font-stretch:62% 125%;font-style:{style}}}")
    return '\n'.join(out)
