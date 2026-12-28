"""Optional one-time conversion: python tools/pack-detector.py path/to/face_detection_yunet_2023mar.onnx (requires onnx)."""
import base64,hashlib,json,sys
from pathlib import Path
import onnx

source=Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest()=='8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4'
g=onnx.load(source).graph
t={a.name:a for a in g.initializer}
ops=[]
for n in g.node:
    if n.op_type=='Transpose':
        break  # decode the output heads directly in channel-major order
    row=[n.op_type,n.input[0],n.output[0]]
    if n.op_type=='Conv':
        w,b=[t[k] for k in n.input[1:]]
        assert w.data_type==b.data_type==1
        row.extend([w.dims[0],w.dims[2],base64.b64encode(w.raw_data+b.raw_data).decode()])
    if n.op_type=='Add':
        row.append(n.input[1])
    ops.append(row)
out=Path(__file__).resolve().parents[1]/'vendor/yunet.json'
out.write_bytes(json.dumps(ops,separators=(',',':')).encode())
