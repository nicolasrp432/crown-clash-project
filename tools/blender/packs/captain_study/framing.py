"""Supply the reference pose to GLB viewers which start with animation disabled."""
import json
from struct import pack, unpack_from

def set_poster(path, clip_name, second):
    data=path.read_bytes()
    size=unpack_from('<I',data,12)[0]
    scene=json.loads(data[20:20+size])
    def values(index,count):
        a=scene['accessors'][index]
        view=scene['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and 'sparse' not in a
        start=28+size+view.get('byteOffset',0)+a.get('byteOffset',0)
        return [unpack_from('<'+'f'*count,data,start+i*view.get('byteStride',count*4)) for i in range(a['count'])]
    clip=next(a for a in scene['animations'] if a['name']==clip_name)
    for channel in clip['channels']:
        node=scene['nodes'][channel['target']['node']]
        if node['name']=='Root':continue
        key=channel['target']['path']
        sampler=clip['samplers'][channel['sampler']]
        times=values(sampler['input'],1)
        nearest=min(range(len(times)),key=lambda i:abs(times[i][0]-second))
        node[key]=values(sampler['output'],4 if key=='rotation' else 3)[nearest]
    new=json.dumps(scene,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
    new+=b' '*(-len(new)%4)
    path.write_bytes(data[:8]+pack('<II',len(data)-size+len(new),len(new))+b'JSON'+new+data[20+size:])
