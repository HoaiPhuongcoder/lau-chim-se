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
def frame():
    # rộng 10, cao 10*FH: thanh hệ số sơn đỏ phía trên, lòng bàn xanh, viền đỏ nẹp vàng
    FH=float(os.environ['FH']); w,h=10,10*FH; B=.18; hd=1.8; s=M.reset(); s.cycles.samples=24; M.rig(s)
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': o.location*=2.6; o.data.size*=2.6; o.data.size_y*=2.6; o.data.energy*=6.5; o.visible_glossy=False
    L=M.mat('lac',(.50,.012,.008),.3,coat=.6); D=M.mat('lac2',(.30,.004,.005),.35,coat=.4); G=GOLD(); top=h/2
    box(0,-hd/2,w-.36,h-hd,-.5,-.35,felt((.004,.07,.04)),.001)
    for q in(-1,1): box(q*(w/2-B/2),-hd/2,B,h-hd,-.5,.25,L,.05); box(q*(w/2-B-.01),-hd/2,.05,h-hd,-.5,.12,G,.015)
    box(0,-h/2+.1,w,.2,-.5,.3,L,.05); box(0,-h/2+.215,w-.3,.05,-.5,.2,G,.015)
    # thanh hệ số: hồi văn vàng trên dưới, bốn ô khung cổ, hoa ngọc hai đầu
    g=M.glow('gg',(1,.60,.09),(1,.50,.03),.16,.24,.35); K=M.mat('lac3',(.13,.002,.004),.4,coat=.3); cy=top-hd/2
    def line(p,m,z,r,closed=False,fill=False):
        u=bpy.data.curves.new('l','CURVE'); u.dimensions='2D' if fill else '3D'; sp=u.splines.new('POLY'); sp.points.add(len(p)-1); sp.use_cyclic_u=closed
        for q,(x,y) in zip(sp.points,p): q.co=(x,y,0,1)
        if fill: u.fill_mode='BOTH'; u.extrude=.02
        else: u.bevel_depth=r; u.bevel_resolution=3
        o=bpy.data.objects.new('l',u); o.location.z=z; u.materials.append(m); bpy.context.collection.objects.link(o)
    box(0,cy,w,hd,-.5,.30,L,.12); ring(w-.06,hd-.06,.09,.2,.42,g,cy,.035)
    for q in(-1,1):
        y=cy+q*(hd/2-.28); box(0,y,w-.24,.30,.2,.33,K,.02); box(0,y-q*.18,w-.24,.05,.2,.40,g,.015)
        for k in range(22):
            x=-4.62+k*.44; a=.10; line([(x-.19,y-a),(x-.19,y+a),(x+.15,y+a),(x+.15,y-a*.55),(x-.06,y-a*.55),(x-.06,y+a*.25),(x+.03,y+a*.25)],g,.345,.021)
    def plaque(x,W,H,n):
        P=[]
        for sx,sy,a0 in((1,1,180),(-1,1,270),(-1,-1,0),(1,-1,90)):
            for t in range(9): a=math.radians(a0+90*(1-t/8)) ; P.append((x+sx*W/2+n*math.cos(a),cy+sy*H/2+n*math.sin(a)))
        return P
    for k in range(4):
        x=-2.775+k*1.85; line(plaque(x,1.62,.84,.17),K,.31,0,True,True); line(plaque(x,1.62,.84,.17),g,.35,.038,True)
        if k: 
            o=box(x-.925,cy,.13,.13,.25,.40,g,.02); o.rotation_euler.z=math.pi/4
    for q in(-1,1):
        x=q*4.24
        for k in range(8):
            a=math.pi*k/4; bpy.ops.mesh.primitive_uv_sphere_add(radius=.155,location=(x+.26*math.cos(a),cy+.26*math.sin(a),.32)); o=bpy.context.object; o.scale.z=.6; o.data.materials.append(g); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_torus_add(major_radius=.235,minor_radius=.045,location=(x,cy,.42)); bpy.context.object.data.materials.append(g); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.22,location=(x,cy,.40)); bpy.context.object.scale.z=.6; bpy.context.object.data.materials.append(M.glow('jd'+str(q),(.01,.45,.18),(0,.4,.12),.12,.10,0)); bpy.ops.object.shade_smooth()
    M.cam(s,max(w,h),0,1200,round(1200*FH),0); M.save(s,M.D+'out/frame.png')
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
