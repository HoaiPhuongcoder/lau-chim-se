import bpy,math,random,sys,os
import tile as M
from mathutils import Vector
def wood(name='wood',c1=(.045,.008,.004),c2=(.20,.045,.016),sc=3.2):
    m=M.mat(name,c1,.28,coat=.8); N,L=m.node_tree.nodes,m.node_tree.links; p=N['Principled BSDF']
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(sc*.22,sc*3,sc); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.2; no.inputs['Detail'].default_value=9; no.inputs['Distortion'].default_value=1.1
    cr=N.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.36; e[0].color=(*c1,1); e[1].position=.68; e[1].color=(*c2,1)
    L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],no.inputs[0]); L.new(no.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],p.inputs['Base Color']); return m
def felt(c=(.006,.115,.07),name='felt'):
    m=M.mat(name,c,.95); N,L=m.node_tree.nodes,m.node_tree.links; no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=260; b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.35; b.inputs['Distance'].default_value=.01; L.new(no.outputs[0],b.inputs['Height']); L.new(b.outputs[0],N['Principled BSDF'].inputs['Normal'])
    N['Principled BSDF'].inputs['Sheen Weight'].default_value=.25; return m
GOLD=lambda:M.mat('gold',(1,.62,.19),.2,1)
def box(cx,cy,w,h,z0,z1,m,bev=.03,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(cx,cy,(z0+z1)/2)); o=bpy.context.object; o.scale=(w,h,z1-z0); bpy.ops.object.transform_apply(location=False,scale=True); o.data.materials.append(m)
    b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=6; bpy.ops.object.shade_smooth(); w=o.modifiers.new('w','WEIGHTED_NORMAL'); return o
def ring(w,h,t,z0,z1,m,cy=0,bev=.02):
    for s in(-1,1): box(0,cy+s*(h-t)/2,w,t,z0,z1,m,bev); box(s*(w-t)/2,cy,t,h-2*t+.002,z0,z1,m,bev)
def button():
    s=M.reset(); s.cycles.samples=64; s.render.film_transparent=True; M.rig(s); [setattr(o,'visible_glossy',False) for o in bpy.data.objects if o.type=='LIGHT' and (o.location.z>6 or o.location.x>3)]; G=GOLD(); J=M.mat('j',(.004,.17,.085),.5); Rm=M.mat('r',(.55,.008,.010),.14,coat=1)
    def tor(R,r,z,m,sz=1):
        bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=128,minor_segments=24,location=(0,0,z)); o=bpy.context.object; o.scale.z=sz; o.data.materials.append(m); bpy.ops.object.shade_smooth()
    def cyl(R,z0,z1,m):
        bpy.ops.mesh.primitive_cylinder_add(vertices=160,radius=R,depth=z1-z0,location=(0,0,(z0+z1)/2)); o=bpy.context.object; o.data.materials.append(m); b=o.modifiers.new('b','BEVEL'); b.width=.02; b.segments=4; b.limit_method='ANGLE'; bpy.ops.object.shade_smooth_by_angle(angle=.6)
    cyl(.97,-.1,.02,G); cyl(.86,0,.06,J); tor(.905,.07,.05,G,1.3); tor(.565,.05,.08,G,1.4)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128,ring_count=64,radius=.535,location=(0,0,.05)); o=bpy.context.object; o.scale.z=.34; o.data.materials.append(Rm); bpy.ops.object.shade_smooth()
    M.cam(s,2,0,420,420,0); M.save(s,M.D+'out/btn.png')
    # vòng 12 hạt vàng, để riêng vì nó xoay
    for q in [q for q in bpy.data.objects if q.type=='MESH']: bpy.data.objects.remove(q)
    for i in range(12):
        a=i*math.tau/12; bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=1,location=(math.cos(a)*.725,math.sin(a)*.725,.08)); q=bpy.context.object; q.scale=(.085,.06,.05); q.rotation_euler.z=a; q.data.materials.append(G); bpy.ops.object.shade_smooth()
    M.save(s,M.D+'out/wheel.png')
def bg():
    s=M.reset(); s.cycles.samples=20; M.rig(s)
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': o.location*=3; o.data.size*=3; o.data.size_y*=3; o.data.energy*=5
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.3
    bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(felt((.20,.006,.012),'silk'))
    random.seed(11); G=GOLD(); names=['fa','zhong','tong1','suo5','wan','tong5','bai','dong','tong2','suo3','tay']; pts=[]; k=0
    for _ in range(900):
        x,y=random.uniform(-10,10),random.uniform(-6.3,6.3)
        if abs(x)<4.2 and abs(y)<4.4 and random.random()<.93: continue
        if any((x-a)**2+(y-b)**2<1.75**2 for a,b in pts) or len(pts)>40: continue
        pts.append((x,y)); o=M.tile(names[k%11],110); k+=1; o.location=(x,y,0); o.rotation_euler.z=random.uniform(-3.1,3.1)
        if random.random()<.22: o.rotation_euler.x=math.pi; o.location.z=M.T
    for _ in range(70):
        x,y=random.uniform(-10,10),random.uniform(-6.3,6.3)
        if any((x-a)**2+(y-b)**2<1.0 for a,b in pts): continue
        bpy.ops.mesh.primitive_torus_add(major_radius=.3,minor_radius=.05,location=(x,y,.05)); q=bpy.context.object; q.data.materials.append(G); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_cylinder_add(radius=.3,depth=.05,location=(x,y,.045),vertices=64); bpy.context.object.data.materials.append(G); bpy.ops.mesh.primitive_cube_add(size=.17,location=(x,y,.05)); bpy.context.object.data.materials.append(M.mat('hole',(.02,.002,.002),.8))
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); o.location=(0,-3.4,15); o.rotation_euler=(math.radians(12.5),0,0); c.lens=36/2/math.tan(math.radians(30)); c.dof.use_dof=True; c.dof.focus_distance=11.5; c.dof.aperture_fstop=.10
    bpy.context.collection.objects.link(o); s.camera=o; s.render.resolution_x,s.render.resolution_y=1120,700; M.save(s,M.D+'out/bg.png')
def woodtex():
    s=M.reset(); s.cycles.samples=32; M.rig(s)
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': o.location*=2; o.data.size*=3; o.data.size_y*=3; o.data.energy*=3
    bpy.ops.mesh.primitive_plane_add(size=30); bpy.context.object.data.materials.append(wood()); M.cam(s,10,0,1000,420,0); M.save(s,M.D+'out/wood.png')
for a in sys.argv[1:]: globals()[a]()
