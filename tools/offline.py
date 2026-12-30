from pathlib import Path
import base64, re, json, mimetypes
dist=Path(__file__).resolve().parents[1]
art=dist/'art'
def data(f):
 return 'data:'+mimetypes.guess_type(f.name)[0]+';base64,'+base64.b64encode(f.read_bytes()).decode()
s=(dist/'index.html').read_text(encoding='utf-8')
scripts=s.count('<script src=')
# Keep the release cache key out of local file paths.
s=re.sub(r'((?:href|src)="[a-z.]+\.(?:css|js))\?v=[0-9.]+"', r'\1"', s)
s=s.replace('<link rel="stylesheet" href="style.css">','<style>'+(dist/'style.css').read_text(encoding='utf-8')+'</style>')
s=re.sub(r'(<script src=")([^"]+)("></script>)',lambda m:'<script>\n'+(dist/m[2]).read_text(encoding='utf-8').replace('</script>','<\\/script>')+'\n</script>',s)
s=s.replace("const originalArt=(id,v=-1)=>'art/m'+id+(v>=0?'_'+v:'')+'.webp'","const originalArt=(id,v=-1)=>baked['m'+id+(v>=0?'_'+v:'')]").replace("const organArt=i=>'art/o'+i+'.webp'","const organArt=i=>baked['o'+i]")
s=s.replace("const el=id=>","const baked="+json.dumps({a.stem:data(a) for a in sorted([*art.glob('m[0-9]*.webp'),*art.glob('o*.webp')])},separators=(',',':'))+";\nconst el=id=>")
s=re.sub(r'art/([a-z0-9_]+\.(?:webp|wav|mp3))',lambda m:data(art/m[1]),s)
s=s.replace('<head>', '<head>\n<!--\n'+(dist/'three-LICENSE.txt').read_text(encoding='utf-8')+'\n'+(dist/'lucide-LICENSE.txt').read_text(encoding='utf-8')+'\n-->')
assert 'art/' not in s and '<link rel="stylesheet"' not in s
assert 'script src' not in s
assert s.count('</script>')==scripts and scripts>0
assert len(s)>4000000
outfile=dist/'MonsterRampage-offline.html'
outfile.write_text(s,encoding='utf-8')
print(outfile, outfile.stat().st_size, 'bytes')
