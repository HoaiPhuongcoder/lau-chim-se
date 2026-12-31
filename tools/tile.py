import bpy,sys,math,os,numpy as np
from PIL import Image,ImageFilter
D='./'
W,H,T,R,TH=.975,1.045,.5,.075,math.radians(7)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.use_denoising=True; s.cycles.max_bounces=8
    s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('THR','4'))
    s.view_settings.view_transform='Standard'; return s
def mat(name,base,rough=.25,metal=0,coat=0,sss=0,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=(*base,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.06
    if sss: p.inputs['Subsurface Weight'].default_value=sss; p.inputs['Subsurface Radius'].default_value=(1,.6,.35); p.inputs['Subsurface Scale'].default_value=.06
    return m
KIND={'scatter':dict(top=(1,.33,.02),tr=.2,tm=0,back=(1,.60,.17),bm=1,ink=(.62,.004,.006),im=0,depth=-.05)}
STD=dict(top=(.80,.81,.70),tr=.2,tm=0,back=(.006,.26,.11),bm=0,ink=None,im=0,depth=.024)
GLD=dict(STD,top=(1,.70,.05),tr=.24,back=(.85,.27,.008))
kind=lambda n:KIND.get(n,GLD if n[0]=='G' else STD)
art=lambda n:D+'art/'+n.lstrip('G')+'.png'
def tilemat(n):
    k=kind(n); m=mat(n,k['top'],k['tr'],k['tm'],coat=.35); t=m.node_tree; N,L=t.nodes,t.links; p=N['Principled BSDF']
    img=N.new('ShaderNodeTexImage'); img.image=bpy.data.images.load(art(n),check_existing=True); img.extension='CLIP'; img.interpolation='Cubic'
    geo=N.new('ShaderNodeTexCoord'); sep=N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Object'],sep.inputs[0])
    lt=N.new('ShaderNodeMath'); lt.operation='LESS_THAN'; lt.inputs[1].default_value=.33; L.new(sep.outputs['Z'],lt.inputs[0])
    def mix(sock,a,b,f,typ):
        x=N.new('ShaderNodeMix'); x.data_type=typ; i=[s for s in x.inputs if s.enabled]; L.new(f,i[0])
        for s,v in zip(i[1:],(a,b)):
            if hasattr(v,'links'): L.new(v,s)
            else: s.default_value=v
        return [o for o in x.outputs if o.enabled][0]
    ink=(*k['ink'],1) if k['ink'] else img.outputs['Color']
    c=mix(0,mix(0,(*k['top'],1),(*k['back'],1),lt.outputs[0],'RGBA'),ink,img.outputs['Alpha'],'RGBA'); L.new(c,p.inputs['Base Color'])
    me=mix(0,mix(0,float(k['tm']),float(k['bm']),lt.outputs[0],'FLOAT'),float(k['im']),img.outputs['Alpha'],'FLOAT'); L.new(me,p.inputs['Metallic'])
    L.new(mix(0,.35,.0,img.outputs['Alpha'],'FLOAT') if not k['im'] else mix(0,.35,.5,img.outputs['Alpha'],'FLOAT'),p.inputs['Coat Weight'])
    if not k['im']: L.new(mix(0,.5,.22,img.outputs['Alpha'],'FLOAT'),p.inputs['Specular IOR Level'])
    if n not in KIND:
        L.new(mix(0,(.10,.055,0,1) if n[0]=='G' else (0,0,0,1),(.30,.09,0,1) if n[0]=='G' else (.002,.11,.045,1),lt.outputs[0],'RGBA'),p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=.8 # cạnh ngọc không bị xám
        g=N.new('ShaderNodeGamma'); g.inputs[1].default_value=1.1; L.new(img.outputs['Color'],g.inputs[0]); [L.remove(l) for l in list(L) if l.from_node==img and l.from_socket.name=='Color' and l.to_node!=g]
        tgt=c.node.inputs; L.new(g.outputs[0],[q for q in tgt if q.enabled][2])
    if n=='scatter': # nền tia nắng, tự phát sáng nhẹ
        im=N.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(D+'art/scatterbg.png',check_existing=True); im.extension='CLIP'
        b=c.node; f=[l for l in L if l.to_node==b and l.from_node.bl_idname=='ShaderNodeMix'][0]; body=f.from_socket; tgt=f.to_socket; L.new(mix(0,body,im.outputs['Color'],im.outputs['Alpha'],'RGBA'),tgt)
        e=mix(0,(0,0,0,1),im.outputs['Color'],im.outputs['Alpha'],'RGBA'); e2=mix(0,e,(.10,0,0,1),img.outputs['Alpha'],'RGBA'); L.new(e2,p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=.4
    return m
def curve(txt,font,size,ext,bev,m,loc,rot=(0,0,0),off=0):
    c=bpy.data.curves.new('t','FONT'); c.body=txt; c.font=bpy.data.fonts.load(D+font,check_existing=True); c.size=size; c.extrude=ext; c.bevel_depth=bev; c.bevel_resolution=4; c.offset=off; c.align_x='CENTER'; c.align_y='CENTER'; c.resolution_u=8
    o=bpy.data.objects.new('t',c); o.location=loc; o.rotation_euler=rot; c.materials.append(m); bpy.context.collection.objects.link(o); return o
def glow(name,base,emi,e,rough=.2,metal=1):
    m=mat(name,base,rough,metal); p=m.node_tree.nodes['Principled BSDF']; p.inputs['Emission Color'].default_value=(*emi,1); p.inputs['Emission Strength'].default_value=e; return m
def scattersym():
    # chữ Hồ sơn đỏ viền vàng trên đĩa vàng tròn
    e=bpy.data.objects.new('p',None); bpy.context.collection.objects.link(e)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=.475,location=(0,0,.12)); o=bpy.context.object; o.scale=(1,1,.22); o.data.materials.append(glow('s3',(1,.62,.08),(1,.66,.12),.9,.3,.3)); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_torus_add(major_radius=.475,minor_radius=.042,major_segments=160,location=(0,0,.15)); o=bpy.context.object; o.data.materials.append(glow('s4',(1,.62,.16),(1,.5,.05),.25,.16)); bpy.ops.object.shade_smooth()
    f='font/y.ttf'; curve('胡',f,.98,.05,.040,glow('g1',(1,.66,.2),(1,.6,.1),.45,.18),(0,0,.30),(0,0,0),.014)
    r=mat('g2',(.70,.006,.010),.16,0,coat=1); curve('胡',f,.98,.05,.016,r,(0,0,.385)); return e
def tile(n,res=420):
    Q=R+.015
    k=kind(n); import bmesh
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(W,H,T),verts=bm.verts); bmesh.ops.translate(bm,vec=(0,0,T/2),verts=bm.verts)
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=R,segments=10,profile=.5,affect='EDGES')
    top=max(bm.faces,key=lambda f:f.calc_center_median().z*10+f.calc_area()); bmesh.ops.inset_individual(bm,faces=[top],thickness=.015,use_even_offset=True); bmesh.ops.delete(bm,geom=[top],context='FACES_ONLY')
    uv=bm.loops.layers.uv.new('u')
    for f in bm.faces:
        for l in f.loops: l[uv].uv=(-1,-1)
    # mặt trên: lưới dày, dịch chuyển thật theo nét khắc
    a=Image.open(art(n)).getchannel('A').filter(ImageFilter.GaussianBlur(5)); A=np.asarray(a,float)/255; A=np.clip((A-.12)/.76,0,1); A=A*A*(3-2*A)
    if n=='scatter': A=.45*A+.55*np.clip((np.asarray(Image.open(D+'art/'+n+'.png').getchannel('A').filter(ImageFilter.GaussianBlur(20)),float)/255-.3)/.7,0,1)
    nx,ny=res,int(res*(H-2*Q)/(W-2*Q)); xs=np.linspace(-(W/2-Q),W/2-Q,nx); ys=np.linspace(-(H/2-Q),H/2-Q,ny); AW,AH=.79,.948
    X,Y=np.meshgrid(xs,ys); U=X/AW+.5; V=Y/AH+.5
    px=np.clip(U*999,0,999); py=np.clip((1-V)*1199,0,1199); x0=px.astype(int).clip(0,998); y0=py.astype(int).clip(0,1198); fx,fy=px-x0,py-y0
    h=(A[y0,x0]*(1-fx)+A[y0,x0+1]*fx)*(1-fy)+(A[y0+1,x0]*(1-fx)+A[y0+1,x0+1]*fx)*fy; h[(U<0)|(U>1)|(V<0)|(V>1)]=0
    Z=T-k['depth']*h+.014*(1-(X/(W/2-Q))**2)**2*(1-(Y/(H/2-Q))**2)**2
    me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); ob=bpy.data.objects.new(n,me)
    g=bpy.data.meshes.new(n+'g'); idx=np.arange(nx*ny).reshape(ny,nx); q=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1).reshape(-1,4)
    g.from_pydata(np.stack([X,Y,Z],-1).reshape(-1,3).tolist(),[],q.tolist()); ul=g.uv_layers.new(name='u'); uvs=np.stack([U,V],-1).reshape(-1,2)[q.reshape(-1)]; ul.data.foreach_set('uv',uvs.reshape(-1).astype('f'))
    og=bpy.data.objects.new(n+'g',g); m=tilemat(n)
    for o in (ob,og):
        bpy.context.collection.objects.link(o); o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    og.parent=ob
    return ob
def area(loc,size,e,col=(1,1,1),tgt=(0,0,0)):
    from mathutils import Vector
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); return o
def world(s,c,e):
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*c,1); b.inputs[1].default_value=e
def cam(s,scale,z,rx,ry,th=TH):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=scale; o=bpy.data.objects.new('c',c); o.location=(0,-math.sin(th)*10,math.cos(th)*10+z); o.rotation_euler=(th,0,0)
    bpy.context.collection.objects.link(o); s.camera=o; s.render.resolution_x,s.render.resolution_y=rx,ry
def catcher():
    bpy.ops.mesh.primitive_plane_add(size=12); p=bpy.context.object; p.is_shadow_catcher=True
def rig(s):
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; N,L=w.node_tree.nodes,w.node_tree.links; b=N['Background']; tc=N.new('ShaderNodeTexCoord'); ma=N.new('ShaderNodeMapping'); ma.inputs['Rotation'].default_value=(0,math.radians(35),0); gr=N.new('ShaderNodeTexGradient'); cr=N.new('ShaderNodeValToRGB')
    L.new(tc.outputs['Generated'],ma.inputs[0]); L.new(ma.outputs[0],gr.inputs[0]); L.new(gr.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],b.inputs[0]); e=cr.color_ramp.elements
    e[0].position=0; e[0].color=(.75,.70,.62,1); e[1].position=.75; e[1].color=(.03,.03,.04,1); x=e.new(.28); x.color=(.10,.09,.09,1); b.inputs[1].default_value=.8
    sp=N.new('ShaderNodeSeparateXYZ'); mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.6; mr.inputs['To Min'].default_value=.14; mr.inputs['To Max'].default_value=.8; L.new(tc.outputs['Generated'],sp.inputs[0]); L.new(sp.outputs[2],mr.inputs[0]); L.new(mr.outputs[0],b.inputs[1])
    area((-3,3,5),(2.2,2.2),350,(1,.955,.87)); area((4,-1.5,3.4),(.8,4),75,(.85,.93,1)); area((-1,-6,3.2),(5,1.5),190,(1,.94,.84)).visible_glossy=False; area((0,-1,7),(3,3),75).visible_glossy=False
def save(s,path): s.render.filepath=path; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for n in sys.argv[1:]:
        s=reset(); s.render.film_transparent=True; s.cycles.samples=int(os.environ.get('SMP','96')); rig(s); sh=n=='shadow'
        if sh: catcher()
        if n in KIND:
            for q in bpy.data.objects:
                if q.type=='LIGHT': q.visible_glossy=q.location.z<6
        o=scattersym() if n=='scatter' else tile('fa' if sh else n)
        if sh:
            for q in (o,*o.children): q.visible_camera=False
        cam(s,1.5,T/2,416,480); save(s,D+'out/'+n+'.png')
