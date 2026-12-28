import pefile, pathlib, hashlib, xml.etree.ElementTree as ET
from pathlib import Path
p=pefile.PE('StarWish.exe')
assert p.FILE_HEADER.Machine==0x8664
assert p.OPTIONAL_HEADER.Subsystem==2
assert p.OPTIONAL_HEADER.Magic==0x20b
assert p.get_warnings()==[]
assert p.FileInfo[0][0].StringTable[0].entries[b'ProductName'].decode()=='星愿手记'
resources={}
for kind in p.DIRECTORY_ENTRY_RESOURCE.entries:
    for entry in kind.directory.entries:
        rec=entry.directory.entries[0].data.struct
        resources[kind.id,entry.id]=p.get_data(rec.OffsetToData,rec.Size)
assert resources[10,101]==Path('StarWish.html').read_bytes()
assert resources[10,102]==Path('wv/build/native/x64/WebView2Loader.dll').read_bytes()
assert resources[24,1]==Path('wish.manifest').read_bytes()
ET.fromstring(resources[24,1])
assert (14,1) in resources and sum(1 for k in resources if k[0]==3)==7
html=resources[10,101].decode('utf8')
assert 'blob:' in html and 'app.astralwish.example' not in html
lib=pefile.PE(data=resources[10,102])
assert lib.FILE_HEADER.Machine==0x8664
assert b'CreateCoreWebView2EnvironmentWithOptions' in {r.name for r in lib.DIRECTORY_ENTRY_EXPORT.symbols}
assert b'GetDpiForSystem' in {r.name for dll in p.DIRECTORY_ENTRY_IMPORT for r in dll.imports}
assert '"v":1,"tab"' not in html
assert 'head-detector' in html and 'createPlayfield' in html and '@@YUNET@@' not in html
assert 'wishWell' in html and 'window.open(' not in html and 'offlineFile(' not in html
print('PE32+ x64 GUI, profile manifest, version, 7-icon set, x64 loader & HTML all verified')
print('sha256 exe',hashlib.sha256(Path("StarWish.exe").read_bytes()).hexdigest())
print('verified embedded UI bytes:', len(resources[10,101]))
