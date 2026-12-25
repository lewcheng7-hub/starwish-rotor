from pathlib import Path
import base64,socket,threading,ipaddress,secrets,sys,io,subprocess
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import tkinter as tk
from tkinter import ttk,messagebox
import qrcode
from PIL import Image
ROOT=Path(sys.argv[0]).resolve().parent.parent
def addresses():
    try:
        s=subprocess.check_output(['powershell.exe','-NoProfile','-NonInteractive','-Command',r"Get-NetIPAddress -AddressFamily IPv4 -AddressState Preferred | Sort-Object @{Expression={if($_.InterfaceAlias -match 'vEthernet|VirtualBox|VMware'){1}else{0}}} | Select-Object -ExpandProperty IPAddress"],creationflags=subprocess.CREATE_NO_WINDOW,timeout=8).decode('ascii')
        values=s.split()
    except Exception:
        values=socket.gethostbyname_ex(socket.gethostname())[2]
    return [a for a in values if any(ipaddress.ip_address(a) in ipaddress.ip_network(n) for n in ['192.168.0.0/16','172.16.0.0/12','10.0.0.0/8'])]
def serve(addr):
    raw=(ROOT/'星愿手记_轮盘篇.html').read_bytes()
    token='/'+secrets.token_urlsafe(14)
    class OnePage(BaseHTTPRequestHandler):
        def setup(self):
            super().setup()
            self.connection.settimeout(9)
        def log_message(self,*a):pass
        def do_GET(self):
            if self.path!=token or self.headers.get('Host')!=host:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Length',str(len(data)))
            self.send_header('Cache-Control','no-store')
            self.send_header('Referrer-Policy','no-referrer')
            self.send_header('X-Content-Type-Options','nosniff')
            self.end_headers()
            if self.command=='GET':self.wfile.write(data)
        do_HEAD=do_GET
    try:server=ThreadingHTTPServer((addr,18628),OnePage)
    except OSError:server=ThreadingHTTPServer((addr,0),OnePage)
    host=addr+':'+str(server.server_port)
    url='http://'+host+token
    stream=io.BytesIO()
    qrcode.make(url,box_size=6,border=4).save(stream,format='PNG')
    code=base64.b64encode(stream.getvalue())
    data=raw.replace(b'id="wifiCode" content=""',b'id="wifiCode" content="'+code+b'"',1)
    threading.Thread(target=server.serve_forever,args=(.12,),daemon=True).start()
    return server,url,code
def gui():
    root=tk.Tk()
    root.title('星愿手记  ·  手机扫码')
    root.configure(bg='#301122')
    root.resizable(False,False)
    def label(t,size=11,color='#fff2dc'):
        e=tk.Label(root,text=t,bg='#301122',fg=color,font=('Microsoft YaHei UI',size),wraplength=450,justify='center')
        e.pack(padx=21,pady=6)
        return e
    label('星愿手记  ·  局域网分享',17,'#ffe09e')
    label('手机和电脑连接同一路由器或手机热点。\n选择电脑的局域网地址，开启后用手机浏览器扫码。')
    choices=addresses()
    combo=ttk.Combobox(root,values=choices,state='readonly',font=('Segoe UI',12),width=24)
    combo.pack(pady=6)
    if choices:combo.current(0)
    status=label('仅分享这一个网页，持码的人可以查看照片。' if choices else '未找到局域网，请连接 Wi-Fi 或热点后重新打开。',10,'#ffdda1')
    pic=label('')
    urlbox=tk.Entry(root,width=53,justify='center',font=('Consolas',10),state='readonly')
    running=None
    def stop():
        nonlocal running
        if running:
            running.shutdown()
            running.server_close()
            running=None
        pic.config(image='')
        pic.image=None
        urlbox.pack_forget()
        combo.configure(state='readonly')
        start.config(text='开启分享')
        status.config(text='已停止分享，旧二维码失效。')
    def toggle():
        nonlocal running
        if running:return stop()
        try:
            running,url,code=serve(combo.get())
            pic.image=tk.PhotoImage(data=code,format='png')
            pic.config(image=pic.image)
            urlbox.config(state='normal')
            urlbox.delete(0,'end')
            urlbox.insert(0,url)
            urlbox.config(state='readonly')
            urlbox.pack(before=start,pady=6,padx=20)
            combo.configure(state='disabled')
            start.config(text='停止分享')
            status.config(text='正在分享。关闭窗口即可停止，新打开时二维码会更新。')
        except Exception as e:
            stop()
            messagebox.showerror('分享未开启',str(e))
    start=tk.Button(root,text='开启分享',font=('Microsoft YaHei UI',12),bg='#ffe2a1',fg='#42162a',command=toggle,width=20)
    start.pack(pady=10)
    if not choices:start.config(state='disabled')
    label('若扫码打不开，请检查两台设备能否互相访问。\n校园网或访客网络可能隔离设备，可改用个人热点。',10)
    def finish():
        stop()
        root.destroy()
    root.protocol('WM_DELETE_WINDOW',finish)
    root.mainloop()
if __name__=='__main__':
    if sys.argv[1:]==['--test']:
        import http.client
        s,u,c=serve('127.0.0.1')
        try:
            h=http.client.HTTPConnection(*s.server_address)
            h.request('GET','/'+u.split('/')[-1])
            res=h.getresponse()
            body=res.read()
            assert res.status==200 and c in body
            assert body.replace(c,b'',1)==(ROOT/'星愿手记_轮盘篇.html').read_bytes()
            for p in ['/','/../','/work','/favicon.ico']:
                h.request('GET',p)
                r=h.getresponse()
                assert r.status==404
                r.read()
            print('Local-only sharing test OK',addresses())
        finally:s.shutdown();s.server_close()
    else:gui()
