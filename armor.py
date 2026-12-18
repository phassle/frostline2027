import bpy as b,json,math
b.ops.wm.read_factory_settings(use_empty=True)
data=[]
def part(x,y,z,w,h,d,c,round=.05,wheel=False):
 if wheel:b.ops.mesh.primitive_cylinder_add(vertices=12,radius=h/2,depth=w,rotation=(0,math.pi/2,0))
 else:b.ops.mesh.primitive_cube_add(size=1)
 o=b.context.object
 if not wheel:o.dimensions=w,h,d
 o.location=x,y,z
 b.ops.object.transform_apply(location=True,rotation=True,scale=True)
 m=o.modifiers.new('edge','BEVEL');m.width=round;m.segments=1
 b.ops.object.modifier_apply(modifier=m.name)
 g=o.data;g.calc_loop_triangles()
 data.append([c,[roundf(a,4) for t in g.loop_triangles for i in t.vertices for a in g.vertices[i].co]])
roundf=round
for s in [-1,1]:
 part(s*1.1,.5,0,.68,.96,4.35,0,.29)
 for i in range(5):part(s*1.45,.49,i*.78-1.56,.09,.63,0,1,.04,True)
 for j in range(4):part(s*1.23,.99,j*1.05-1.57,.67,.54,1,2,.08)
 part(s*.86,1,-2.16,.41,.19,.12,3)
part(0,.98,0,2.38,.9,4.45,1,.26)
part(0,1.3,-.25,2.15,.42,3.54,2,.12)
part(0,1.8,.1,2.18,.98,2.46,2,.29)
part(0,2.29,.1,.36,.04,1.85,3,.01)
part(.56,2.36,.44,.61,.21,.7,1)
part(-.79,2.7,.73,.05,1.6,.05,0,.01)
part(0,1.86,-2.34,.27,.25,3.85,0)
part(0,1.86,-4.06,.4,.36,.89,1)
part(0,1.86,-3.84,.42,.38,.16,3)
open('client/armor.js','w').write('const armor='+json.dumps(data))
