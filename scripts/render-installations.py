"""Bake reference thumbnails with the actual GLSL ES shaders (Mesa EGL, no window).
Usage: python scripts/render-installations.py [output-directory]
"""
from ctypes import CDLL, POINTER, byref, c_char_p, c_float, c_int, c_size_t, c_uint, c_ubyte, c_void_p
from pathlib import Path
from PIL import Image
from math import sin, cos
import sys, re, subprocess, json
import numpy as np
root=Path(__file__).resolve().parents[1]
assets=Path(sys.argv[1]) if len(sys.argv)>1 else root/'web/atlas/installations'
assets.mkdir(parents=True,exist_ok=True)
W,H,N=560,400,1024
P,I,U,F,S,B,C=c_void_p,c_int,c_uint,c_float,c_size_t,c_ubyte,c_char_p
def bind(lib,name,result,*args):
    f=getattr(lib,name);f.restype=result;f.argtypes=args;return f
egl=CDLL('libEGL.so.1');gl=CDLL('libGLESv2.so.2')
display=bind(egl,'eglGetPlatformDisplay',P,U,P,POINTER(I))(0x31DD,None,None)
assert bind(egl,'eglInitialize',U,P,POINTER(I),POINTER(I))(display,None,None),'EGL surfaceless unavailable'
assert bind(egl,'eglBindAPI',U,U)(0x30A0)
attrs=(I*17)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3031,0,0x3038)
conf=P();n=I()
assert bind(egl,'eglChooseConfig',U,P,POINTER(I),POINTER(P),I,POINTER(I))(display,attrs,byref(conf),1,byref(n)) and n.value
surface=bind(egl,'eglCreatePbufferSurface',P,P,P,POINTER(I))(display,conf,(I*5)(0x3057,W,0x3056,H,0x3038))
context=bind(egl,'eglCreateContext',P,P,P,P,POINTER(I))(display,conf,None,(I*3)(0x3098,3,0x3038))
assert bind(egl,'eglMakeCurrent',U,P,P,P,P)(display,surface,surface,context)
def g(name,r,*a):return bind(gl,'gl'+name,r,*a)
def invoke(name,types,*args):return g(name,None,*types)(*args)
src=(root/'web/atlas/installation-viewer.js').read_text()
def linked(a,b):
    pr=g('CreateProgram',U)()
    for tag,key in [(0x8B31,a),(0x8B30,b)]:
        vs=g('CreateShader',U,U)(tag)
        code=C(re.search(r'const '+key+r'=`([\s\S]*?)`;',src)[1].encode())
        invoke('ShaderSource',[U,I,POINTER(C),P],vs,1,byref(code),None)
        invoke('CompileShader',[U],vs)
        ok=I();invoke('GetShaderiv',[U,U,POINTER(I)],vs,0x8B81,byref(ok))
        if not ok.value:
            from ctypes import create_string_buffer
            msg=create_string_buffer(8192);invoke('GetShaderInfoLog',[U,I,P,P],vs,8192,None,msg)
            raise RuntimeError(msg.value)
        invoke('AttachShader',[U,U],pr,vs)
        invoke('DeleteShader',[U],vs)
    invoke('LinkProgram',[U],pr);ok=I()
    invoke('GetProgramiv',[U,U,POINTER(I)],pr,0x8B82,byref(ok))
    assert ok.value,'Program failed to link'
    return pr
main=linked('vtx','frag');shadow=linked('shadowVertex','shadowFragment')
def use(pr):invoke('UseProgram',[U],pr)
def uni(pr,key):return g('GetUniformLocation',I,U,C)(pr,key.encode())
def matrix(pr,key,mat):invoke('UniformMatrix4fv',[I,I,B,P],uni(pr,key),1,0,mat.ctypes.data)
def vector(pr,key,v):invoke('Uniform3f',[I,F,F,F],uni(pr,key),*v)
def gen(key):
    x=U();invoke('Gen'+key,[I,POINTER(U)],1,byref(x));return x.value
norm=lambda x:x/np.linalg.norm(x)
def ortho(v,center,w,h,d):
    r=norm(np.cross([0,1,0],v));u=np.cross(v,r)
    axes=np.array([r/w,u/h,-v/d])
    return np.array([[*row,-row@center] for row in axes]+[[0,0,0,1]],dtype='f').T.copy()
light=norm(np.array([-.52,.96,.59]));ls=ortho(light,[0,.7,0],8.3,8.3,11)
yaw,pitch=.63,.47
eye=np.array([sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)])
camera=ortho(eye,[0,1,0],7.95,7.95*H/W,13)
vao,vbo,tex,fbo=(gen(k) for k in ('VertexArrays','Buffers','Textures','Framebuffers'))
TEX=0x0DE1;FB=0x8D40;ARR=0x8892
bindtex=lambda x:invoke('BindTexture',[U,U],TEX,x)
bindfb=lambda x:invoke('BindFramebuffer',[U,U],FB,x)
invoke('BindVertexArray',[U],vao);invoke('BindBuffer',[U,U],ARR,vbo)
for i,size,off in [(0,3,0),(1,3,12),(2,4,24)]:
    invoke('VertexAttribPointer',[U,I,U,B,I,P],i,size,0x1406,0,40,off)
    invoke('EnableVertexAttribArray',[U],i)
bindtex(tex)
invoke('TexImage2D',[U,I,I,I,I,I,U,U,P],TEX,0,0x81A6,N,N,0,0x1902,0x1405,None)
for key,val in [(0x2800,0x2600),(0x2801,0x2600),(0x2802,0x812F),(0x2803,0x812F)]:
    invoke('TexParameteri',[U,U,I],TEX,key,val)
bindfb(fbo);invoke('FramebufferTexture2D',[U,U,U,U,I],FB,0x8D00,TEX,tex,0)
invoke('DrawBuffers',[I,POINTER(U)],1,(U*1)(0));invoke('ReadBuffer',[U],0)
assert g('CheckFramebufferStatus',U,U)(FB)==0x8CD5
bindfb(0);invoke('Enable',[U],0x0B71)
data=json.loads(subprocess.check_output(['node','-e',r"""
 const fs=require('fs'),vm=require('vm');
 const m=vm.runInNewContext(fs.readFileSync('web/atlas/installation-models.js','utf8')+'\nvoltModels');
 console.log(JSON.stringify(Object.fromEntries(Object.keys(m.catalog).map(k=>[k,Array.from(m.mesh(k))]))));
"""],cwd=root))
for k,verts in data.items():
    mesh=np.array(verts,dtype='f')
    invoke('BufferData',[U,S,P,U],ARR,mesh.nbytes,mesh.ctypes.data,0x88E4)
    bindtex(0);bindfb(fbo);invoke('Viewport',[I,I,I,I],0,0,N,N)
    invoke('Clear',[U],0x0100);use(shadow);matrix(shadow,'lightSpace',ls)
    invoke('DrawArrays',[U,I,I],4,0,len(mesh)//10)
    bindfb(0);bindtex(tex);invoke('Viewport',[I,I,I,I],0,0,W,H)
    invoke('ClearColor',[F,F,F,F],0,0,0,0);invoke('Clear',[U],0x4100)
    use(main);matrix(main,'camera',camera);matrix(main,'lightSpace',ls)
    vector(main,'eye',eye);vector(main,'sun',light);invoke('Uniform1i',[I,I],uni(main,'shadowMap'),0)
    invoke('DrawArrays',[U,I,I],4,0,len(mesh)//10)
    pixels=(B*(W*H*4))();invoke('ReadPixels',[I,I,I,I,U,U,P],0,0,W,H,0x1908,0x1401,pixels)
    err=g('GetError',U)()
    assert not err,hex(err)
    im=Image.frombytes('RGBA',(W,H),bytes(pixels)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    assert im.getbbox() and 30000<np.count_nonzero(np.asarray(im.getchannel('A'))),k
    im.save(assets/(k+'.webp'),quality=87,method=6)
    print(k,im.getbbox())
