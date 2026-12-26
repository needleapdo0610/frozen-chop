import re,glob,subprocess,os
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
d='node_modules/@fontsource/chiron-goround-tc/files/'
txt=''.join(open(f).read() for f in glob.glob('js/*.js'))+open('index.html').read() if os.path.exists('index.html') else ''.join(open(f).read() for f in glob.glob('js/*.js'))
need={ord(c) for c in txt if ord(c)>126 or 32<=ord(c)<=126}|{ord(c) for c in '，。、！？「」　…：（）×→・一二三四五六七八九十百'}
for w in ('700','900'):
    left=set(need);parts=[]
    fs=[d+f'chiron-goround-tc-latin-{w}-normal.woff2']+sorted(glob.glob(d+f'chiron-goround-tc-*-{w}-normal*.woff2'))
    for f in fs:
        if not left or not os.path.exists(f): continue
        t=TTFont(f);have=set(t.getBestCmap())&left
        if not have: continue
        left-=have;o=subset.Options();o.layout_features=[];o.hinting=False;o.notdef_outline=True;o.drop_tables+=['GSUB','GPOS','GDEF','vhea','vmtx','VORG','BASE']
        s=subset.Subsetter(o);s.populate(unicodes=have);s.subset(t);t.flavor=None;p=f'/tmp/p{w}_{len(parts)}.ttf';t.save(p);parts.append(p)
    m=Merger().merge(parts);os.makedirs('fonts',exist_ok=True);m.save(f'fonts/goround-{w}.ttf');m.flavor='woff2';m.save(f'fonts/goround-{w}.woff2')
    print(w,len(parts),'missing',''.join(map(chr,left)),os.path.getsize(f'fonts/goround-{w}.woff2'))
