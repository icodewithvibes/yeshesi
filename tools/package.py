"""Build the single-file, offline YesHesi edition. Standard library only."""
import base64, json, re, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
assets=root/'drive'
def data(mime,raw):
 return 'data:'+mime+';base64,'+base64.b64encode(raw).decode('ascii')
files={}
for path in sorted(assets.iterdir()):
 mime={'.bin':'application/octet-stream','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.ogg':'audio/ogg'}.get(path.suffix)
 if mime:files['drive/'+path.name]=data(mime,path.read_bytes())
imports={}
for f in sorted(assets.glob('*.js')):
 if f.name=='peer.min.js':continue
 src=f.read_text(encoding='utf8').replace('<br><a href="classic.html">Open the classic game</a>', '')
 src=src.replace("art.src='drive/crests.png'","art.src=window.media['drive/crests.png']")
 src=src.replace("vinyl.src='drive/vinyl.png'","vinyl.src=window.media['drive/vinyl.png']")
 src=re.sub(r"""from\s*['"]\./([\w.-]+\.js)['"]""",r"from 'yh/\1'",src)
 src=src.replace("fetch('drive/'+(lite?'traffic':'shell')+i+'.bin')","fetch(window.media['drive/'+(lite?'traffic':'shell')+i+'.bin'])")
 src=src.replace("loader.loadAsync(path.includes('/')?path:'drive/'+path)","loader.loadAsync(window.media[path.includes('/')?path:'drive/'+path])")
 src=src.replace("src=\\\"drive/car'+i+'.jpg\\\"", "src=\\\"'+window.media['drive/car'+i+'.jpg']+'\\\"")
 src=src.replace("""src="drive/car'+i+'.jpg" ""","""src="'+window.media['drive/car'+i+'.jpg']+'" """)
 src=src.replace('pic.src="drive/car"+car+".jpg"', 'pic.src=window.media["drive/car"+car+".jpg"]')
 src=src.replace("pic.src='drive/'+key+i+'.jpg'","pic.src=window.media['drive/'+key+i+'.jpg']")
 imports['yh/'+f.name]=data('text/javascript',src.encode('utf8'))
s=(root/'index.html').read_text(encoding='utf8')
s=s.replace('<script src="drive/peer.min.js"></script>', '<script>'+ (assets/'peer.min.js').read_text(encoding='utf8')+'\n</script>')
s=s.replace('</body>', '<!-- '+(assets/'PEERJS-LICENSE.txt').read_text(encoding='utf8')+' -->\n</body>')
s=re.sub(r'<link rel="stylesheet" href="drive/([^"]+)">',lambda m:'<style>'+(assets/m[1]).read_text(encoding='utf8')+'</style>',s)
s=s.replace('src="drive/arrival.webp"', 'src="'+files.pop('drive/arrival.webp')+'"')
s=s.replace("url('portraits.webp')","url('"+files.pop('drive/portraits.webp')+"')")
for name in ('geist','instrument','michroma'):
 s=s.replace("url('"+name+".woff2')","url('"+data('font/woff2',(assets/(name+'.woff2')).read_bytes())+"')")
for font in ('geist','instrumentserif','michroma'):
 s=s.replace('</body>', '<!-- '+(assets/(font+'-LICENSE.txt')).read_text(encoding='utf8')+' -->\n</body>')
s=s.replace('<script type="module" src="./drive/app.js"></script>', '<script>window.media='+json.dumps(files)+'</script><script type="importmap">'+json.dumps({'imports':imports})+'</script><script type="module">import "yh/app.js"</script>')
s=s.replace('<a href="classic.html">Original game &amp; multiplayer ↗</a>', '<span>YESHESI &nbsp; / &nbsp; PACIFIC LOOP</span>')
s=s.replace('</body>', '<!-- '+(assets/'THREE-LICENSE.txt').read_text(encoding='utf8')+' -->\n</body>')
s=s.replace('</body>', '<!-- '+(assets/'CIRCUIT-LICENSE.txt').read_text(encoding='utf8')+' -->\n</body>')
s=s.replace('</body>', '<!-- '+(assets/'CONTACTS.txt').read_text(encoding='utf8')+' -->\n</body>')
dest=Path(sys.argv[1]) if len(sys.argv)>1 else root/'YesHesi.html'
dest.write_text(s,encoding='utf8')
print(dest,dest.stat().st_size,'bytes')
