"""Read-only inventory for the supplied binary FBX and GLB archives. Python 3.11."""
import argparse, array, collections, hashlib, json, math, pathlib, struct, sys, zipfile, zlib

LIMIT = 192 * 1024**2

def require(ok, why):
    if not ok:
        raise ValueError(why)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def picture(data):
    if data.startswith(b'\x89PNG\r\n\x1a\n'):
        w, h = struct.unpack_from('>II', data, 16)
        fmt = 'png'
    elif data.startswith(b'\xff\xd8'):
        i = 2
        while i + 9 < len(data):
            marker = data[i+1]
            size = struct.unpack_from('>H', data, i+2)[0]
            require(data[i] == 255 and size >= 2, 'JPEG segment')
            if marker in (192, 193, 194):
                h, w = struct.unpack_from('>HH', data, i+5)
                break
            i += size+2
        else:
            raise ValueError('JPEG header missing')
        fmt = 'jpeg'
    else:
        raise ValueError('unsupported image')
    require(0 < w <= 16384 and 0 < h <= 16384, 'image dimensions')
    return dict(format=fmt, width=w, height=h, sha256=digest(data), bytes=len(data))

def bounds(xyz):
    require(len(xyz) >= 3 and len(xyz)%3 == 0 and all(map(math.isfinite, xyz)), 'positions')
    return [[round(f(xyz[i::3]),6) for i in range(3)] for f in (min,max)]

def glb(b):
    require(struct.unpack_from('<4sII',b) == (b'glTF',2,len(b)), 'GLB header')
    size, typ = struct.unpack_from('<I4s', b, 12)
    require(typ == b'JSON', 'JSON chunk')
    doc = json.loads(b[20:20+size])
    length, typ = struct.unpack_from('<I4s', b, 20+size)
    buf = memoryview(b)[28+size:]
    require(typ == b'BIN\0' and length == len(buf), 'BIN chunk')
    def view(i):
        v = doc['bufferViews'][i]
        start = v.get('byteOffset',0)
        require(v['buffer']==0 and 0<=start<=start+v['byteLength']<=len(buf),'buffer bounds')
        return buf[start:start+v['byteLength']]
    def values(i, kind):
        a = doc['accessors'][i]
        code = {5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]
        fmt = '<'+code*(3 if kind=='VEC3' else 1)
        stride = doc['bufferViews'][a['bufferView']].get('byteStride',struct.calcsize(fmt))
        require('sparse' not in a and a['type']==kind and stride>=struct.calcsize(fmt),'accessor layout')
        data = view(a['bufferView'])
        pos = a.get('byteOffset',0)
        for j in range(a['count']):
            yield from struct.unpack_from(fmt,data,pos+j*stride)
    images = [picture(bytes(view(image['bufferView']))) for image in doc['images']]
    mats = []
    for m in doc['materials']:
        slots = {}
        for k,t in {**m,**m.get('pbrMetallicRoughness',{})}.items():
            if k.endswith('Texture'):
                source = doc['textures'][t['index']]['source']
                require(0<=source<len(images),'missing material image')
                slots[k]=source
        mats.append(dict(slots=slots,alpha=m.get('alphaMode','OPAQUE'),twoSided=m.get('doubleSided',False)))
    parts=[]
    for mesh in doc['meshes']:
        for p in mesh['primitives']:
            attrs=p['attributes']
            require(p.get('mode',4)==4 and 0<=p['material']<len(mats),'primitive')
            xyz=array.array('f',values(attrs['POSITION'],'VEC3'))
            n=len(xyz)//3
            idx=array.array('I',values(p['indices'],'SCALAR')) if 'indices' in p else range(n)
            require(len(idx)%3==0 and max(idx)<n,'indices')
            parts.append(dict(vertices=n,triangles=len(idx)//3,localBounds=bounds(xyz),
                              attributes=sorted(attrs),material=p['material']))
    return dict(parts=parts,materials=mats,images=images,nodes=[{k:v for k,v in n.items()
        if k in ('mesh','matrix','translation','rotation','scale')} for n in doc['nodes']])

def fbx(b):
    require(b.startswith(b'Kaydara FBX Binary  \x00\x1a\x00'),'FBX header')
    version=struct.unpack_from('<I', b, 23)[0]
    fmt='<QQQB' if version>=7500 else '<IIIB'
    header=struct.calcsize(fmt)
    budget=512*1024**2
    def prop(i):
        nonlocal budget
        tag=chr(b[i])
        i+=1
        if tag in 'YCFDIL':
            code='<'+dict(Y='h',C='?',F='f',D='d',I='i',L='q')[tag]
            return struct.unpack_from(code,b,i)[0],i+struct.calcsize(code)
        if tag in 'SR':
            n=struct.unpack_from('<I',b,i)[0]
            i+=4
            return (b[i:i+min(n,1024)].decode('utf8','replace') if tag=='S' else memoryview(b)[i:i+n]),i+n
        require(tag in 'fdilbc','array type')
        n,enc,size=struct.unpack_from('<III',b,i)
        i+=12
        data=array.array({'l':'q','c':'b'}.get(tag,tag))
        length=n*data.itemsize
        budget-=length
        require(budget>=0 and enc in (0,1) and i+size<=len(b),'FBX array bounds')
        src=b[i:i+size]
        if enc:
            stream=zlib.decompressobj()
            src=stream.decompress(src,length+1)
            require(stream.eof,'invalid compressed array')
        require(len(src)==length,'array size')
        data.frombytes(src)
        if sys.byteorder!='little':
            data.byteswap()
        return data,i+size
    def walk(i,end,depth=0):
        require(depth<=64,'FBX recursion')
        nodes=[]
        while i+header<=end:
            stop,count,nbytes,nameSize=struct.unpack_from(fmt,b,i)
            if not stop:
                break
            i+=header
            name=b[i:i+nameSize].decode('utf8')
            i+=nameSize
            require(i+nbytes<=stop<=end and count<=100000,'FBX offsets')
            valueEnd=i+nbytes
            props=[]
            for _ in range(count):
                v,i=prop(i)
                props.append(v)
            require(i==valueEnd,'property size')
            nodes.append((name,props,walk(i,stop,depth+1)))
            i=stop
        return nodes
    roots={k:c for k,p,c in walk(27,len(b))}
    parts,materials,images,links,models=[],[],[],[],[]
    media={}
    def settings(children,allowed):
        return {p[0]:p[4:] for k,_,cc in children if k=='Properties70' for a,p,_ in cc if a=='P' and p[0] in allowed}
    for k,p,c in roots['Objects']:
        if k=='Geometry' and p[2]=='Mesh':
            d={name:props for name,props,_ in c}
            xyz=d['Vertices'][0]
            faces=d['PolygonVertexIndex'][0]
            polygons=triangles=width=0
            for x in faces:
                require(0<=(~x if x<0 else x)<len(xyz)//3,'FBX vertex reference')
                width+=1
                if x<0:
                    require(width>=3,'invalid polygon')
                    polygons+=1
                    triangles+=width-2
                    width=0
            require(not width,'unterminated polygon')
            parts.append(dict(vertices=len(xyz)//3,polygons=polygons,triangles=triangles,
                localBounds=bounds(xyz),attributes=sorted(a for a in d if a.startswith('LayerElement'))))
        elif k=='Video':
            blobs=[q[0] for a,q,_ in c if a=='Content' and q and q[0]]
            media[str(p[0])]=picture(bytes(blobs[0])) if blobs else None
        elif k=='Material':
            materials.append(str(p[0]))
        elif k=='Texture':
            files=[q[0].replace('\\','/').split('/')[-1] for a,q,_ in c if a in ('FileName','RelativeFilename')]
            images.append(dict(id=str(p[0]),file=next((f for f in files if f),None)))
        elif k=='Model':
            models.append(settings(c,{'Lcl Scaling','Lcl Rotation','Lcl Translation','RotationPivot','ScalingPivot','GeometricTranslation'}))
    for a,p,_ in roots.get('Connections',[]):
        if a=='C' and len(p)>=3 and str(p[1]) in media:
            for tex in images:
                if tex['id']==str(p[2]):
                    tex['embedded']=media[str(p[1])]
        if a=='C' and len(p)>3 and str(p[2]) in materials:
            links.append(dict(texture=str(p[1]),material=str(p[2]),slot=p[3]))
    require(parts,'no geometry')
    return dict(parts=parts,materials=materials,textures=images,connections=links,models=models,
                units=settings(roots.get('GlobalSettings',[]),{'UnitScaleFactor','UpAxis','UpAxisSign','FrontAxis','FrontAxisSign'}),version=version)

def inspect(path):
    with path.open('rb') as f:
        sha=hashlib.file_digest(f,'sha256').hexdigest()
    assets=[]
    with zipfile.ZipFile(path) as archive:
        items=[f for f in archive.infolist() if not f.is_dir()]
        names={f.filename for f in items}
        require(len(names)==len(items)<=500 and sum(f.file_size for f in items)<1024**3,'archive bounds')
        for f in items:
            name=f.filename
            p=pathlib.PurePosixPath(name)
            require(not p.is_absolute() and not {'..','.'}.intersection(p.parts) and ':' not in name and '\\' not in name,'archive path')
            require(p.suffix.lower() in ('.fbx','.glb','.png') and f.file_size<=LIMIT,'unhandled member')
        for name in sorted(names):
            p=pathlib.PurePosixPath(name)
            if p.suffix.lower()=='.png':
                continue
            data=archive.read(name)
            info=glb(data) if p.suffix.lower()=='.glb' else fbx(data)
            if p.suffix.lower()=='.fbx':
                pics={}
                for n in sorted(names):
                    q=pathlib.PurePosixPath(n)
                    if q.suffix.lower()=='.png' and p.parent==q.parent:
                        pics[q.name]=picture(archive.read(n))
                info['images']=pics
                for t in info['textures']:
                    t['externalFilenameMatch']=t['file'] in pics
                    if t.get('embedded'):
                        t['identicalSidecars']=[n for n,v in pics.items() if v['sha256']==t['embedded']['sha256']]
            assets.append(dict(file=name,sha256=digest(data),bytes=len(data),**info))
    return dict(archive=path.name,sha256=sha,assets=assets,
                triangles=sum(part['triangles'] for a in assets for part in a['parts']),
                members=dict(collections.Counter(pathlib.PurePosixPath(n).suffix.lower() for n in names)))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('archives',type=pathlib.Path,nargs='+')
    parser.add_argument('--out',type=pathlib.Path,required=True)
    args=parser.parse_args()
    report={'version':1,'inputs':[inspect(p) for p in args.archives],
            'scope':'Meshy original exports. Local bounds before node transforms. FBX polygon triangle equivalents. License, fit, pivots, pixel content, GPU and runtime validation pending.'}
    require(args.out.suffix=='.json','output must be JSON')
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_text(json.dumps(report,ensure_ascii=False,indent=2,allow_nan=False)+'\n','utf8')
    for a in report['inputs']:
        print(a['archive'],a['members'],a['triangles'],a['sha256'])
