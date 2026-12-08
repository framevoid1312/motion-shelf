import json
s=open('src.html').read()
s=s.replace('/*SPEC*/','const SPEC='+json.dumps(json.load(open('spec.json')),separators=(',',':'))+';')
s=s.replace('/*SCRAMBLE*/',open('scramble.js').read())
open('index.html','w').write(s)
