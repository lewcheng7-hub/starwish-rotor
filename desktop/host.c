// Astral Wish — a standalone Win32 host for the bundled offline simulator.
#define UNICODE
#define _UNICODE
#define COBJMACROS
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <shlobj.h>
#include <shellapi.h>
#include <shlwapi.h>
#include <strsafe.h>
#include "WebView2.h"

#ifdef FRIEND_EDITION
#define TITLE L"星愿手记  ·  好友版"
#define CLASSNAME L"AstralWishGiftWin32"
#define HOST L"friends.astralwish.example"
#define SINGLETON L"Local\\AstralWish_Gift_A"
#define PREP_ERROR L"请完整解压好友包，保留同一文件夹里的 StarWish.exe 和 StarWish.html。也可以直接用浏览器打开 StarWish.html。"
#else
#define SINGLETON L"Local\\AstralWish_Rotor_v2"
#define PREP_ERROR L"无法在本地应用数据目录中准备文件。请检查可用空间和写入权限。"
#define TITLE L"星愿手记  ·  溪谷山庄 2.3    |    F11 全屏"
#define CLASSNAME L"AstralWishRotorV2"
#define HOST L"rotor.astralwish.example"
#endif
#define HOME L"https://" HOST L"/StarWish.html"
#define WM_FALLBACK (WM_APP+1)
static HWND window;
static WCHAR root[MAX_PATH],content[MAX_PATH],dataPath[MAX_PATH],dllPath[MAX_PATH],pagePath[MAX_PATH],uri[2048];
static ICoreWebView2Controller *controller;
static ICoreWebView2 *browser;
static HBRUSH dark;
static BOOL online=FALSE,closing=FALSE;
static const GUID unknownID={0,0,0,{0xc0,0,0,0,0,0,0,0x46}};
static const GUID envID={0x4e8a3389,0xc9d8,0x4bd2,{0xb6,0xb5,0x12,0x4f,0xee,0x6c,0xc1,0x4d}};
static const GUID controllerID={0x6c4819f3,0xc9b7,0x4260,{0x81,0x27,0xc9,0xf5,0xbd,0xe7,0xf6,0x8c}};
static const GUID doneID={0xd33a35bf,0x1c49,0x4f98,{0x93,0xab,0x00,0x6e,0x05,0x33,0xfe,0x1c}};
static const GUID startID={0x9adbe429,0xf36d,0x432b,{0x9d,0xdc,0xf8,0x88,0x1f,0xbd,0x76,0xe3}};
static const GUID view3ID={0xa0d6df20,0x3b92,0x416d,{0xaa,0x0c,0x43,0x7a,0x9c,0x72,0x78,0x57}};

static BOOL directory(LPCWSTR p) {
    if(CreateDirectoryW(p,NULL))return TRUE;
    DWORD a=GetFileAttributesW(p);
    return a!=INVALID_FILE_ATTRIBUTES && (a & FILE_ATTRIBUTE_DIRECTORY) && !(a&FILE_ATTRIBUTE_REPARSE_POINT);
}
static BOOL join(WCHAR *out,LPCWSTR dir,LPCWSTR file) {
    return SUCCEEDED(StringCchCopyW(out,MAX_PATH,dir)) &&
           SUCCEEDED(StringCchCatW(out,MAX_PATH,L"\\")) &&
           SUCCEEDED(StringCchCatW(out,MAX_PATH,file));
}
static BOOL resourceToDisk(int id,LPCWSTR dir,LPCWSTR path) {
    HMODULE me=GetModuleHandleW(NULL);
    HRSRC res=FindResourceW(me,MAKEINTRESOURCEW(id),RT_RCDATA);
    if(!res)return FALSE;
    BYTE *data=(BYTE*)LockResource(LoadResource(me,res));
    DWORD size=SizeofResource(me,res);
    if(!data||!size)return FALSE;
    HANDLE old=CreateFileW(path,GENERIC_READ,FILE_SHARE_READ,NULL,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,NULL);
    if(old!=INVALID_HANDLE_VALUE){
        DWORD bytes=0,pos=0;
        BYTE buf[8192];
        BOOL match=GetFileSize(old,NULL)==size;
        while(match&&pos<size){
            DWORD part=(size-pos>sizeof(buf))?(DWORD)sizeof(buf):size-pos;
            match=ReadFile(old,buf,part,&bytes,NULL)&&bytes==part&&memcmp(data+pos,buf,part)==0;
            pos+=part;
        }
        CloseHandle(old);
        if(match)return TRUE;
    }
    WCHAR temp[MAX_PATH];
    if(!GetTempFileNameW(dir,L"ASW",0,temp))return FALSE;
    HANDLE out=CreateFileW(temp,GENERIC_WRITE,0,NULL,TRUNCATE_EXISTING,FILE_ATTRIBUTE_NORMAL,NULL);
    DWORD count=0;
    BOOL ok=(out!=INVALID_HANDLE_VALUE)&&WriteFile(out,data,size,&count,NULL)&&count==size;
    if(out!=INVALID_HANDLE_VALUE)CloseHandle(out);
    if(ok)ok=MoveFileExW(temp,path,MOVEFILE_REPLACE_EXISTING|MOVEFILE_WRITE_THROUGH);
    if(!ok)DeleteFileW(temp);
    return ok;
}
#ifdef FRIEND_EDITION
// Only accept our packaged static web app. The variable region is a JSON
// script island. It contains no tags or raw angle brackets.
static HANDLE card = INVALID_HANDLE_VALUE;
static BOOL validFriendPage(void) {
    HRSRC r=FindResourceW(NULL,MAKEINTRESOURCEW(101),RT_RCDATA);
    if(!r)return FALSE;
    const BYTE *base=(const BYTE*)LockResource(LoadResource(NULL,r));
    DWORD total=SizeofResource(NULL,r);
    static const char needle[]="__ASTRAL_CARD_DATA__";
    const DWORD k=(DWORD)(sizeof(needle)-1);
    if(!base||total<=k)return FALSE;
    DWORD left=0;
    while(left<total-k && memcmp(base+left,needle,k)!=0)left++;
    if(left>=total-k)return FALSE;
    DWORD right=total-left-k;
    card=CreateFileW(pagePath,GENERIC_READ,FILE_SHARE_READ,NULL,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,NULL);
    if(card==INVALID_HANDLE_VALUE)return FALSE;
    LARGE_INTEGER size;
    if(!GetFileSizeEx(card,&size)||size.QuadPart<=left+right||size.QuadPart>128LL*1024*1024)return FALSE;
    DWORD length=(DWORD)size.QuadPart, read=0;
    BYTE *all=HeapAlloc(GetProcessHeap(),0,length);
    if(!all)return FALSE;
    BOOL ok=ReadFile(card,all,length,&read,NULL)&&read==length
      &&!memcmp(all,base,left)&&!memcmp(all+length-right,base+left+k,right)
      &&all[left]=='{'&&all[length-right-1]=='}'
      &&!memchr(all+left,'<',length-left-right)
      &&!memchr(all+left,0,length-left-right);
    HeapFree(GetProcessHeap(),0,all);
    return ok;
}
static BOOL prepare(void){
    WCHAR dir[MAX_PATH];DWORD size=GetModuleFileNameW(NULL,content,MAX_PATH);
    if(!size||size>=MAX_PATH||!PathRemoveFileSpecW(content))return FALSE;
    if(FAILED(SHGetFolderPathW(NULL,CSIDL_LOCAL_APPDATA|CSIDL_FLAG_CREATE,NULL,SHGFP_TYPE_CURRENT,dir)))return FALSE;
    return join(root,dir,L"AstralWishFriends")&&directory(root)
       &&join(dataPath,root,L"Profile")&&directory(dataPath)
       &&join(pagePath,content,L"StarWish.html")&&validFriendPage()
       &&join(dllPath,root,L"WebView2Loader.dll");
}
#else
static BOOL prepare(void) {
    WCHAR dir[MAX_PATH];
    if(FAILED(SHGetFolderPathW(NULL,CSIDL_LOCAL_APPDATA|CSIDL_FLAG_CREATE,NULL,SHGFP_TYPE_CURRENT,dir)))return FALSE;
    return join(root,dir,L"AstralWishRotor")&&directory(root)
        &&join(content,root,L"Offline")&&directory(content)
        &&join(dataPath,root,L"Profile")&&directory(dataPath)
        &&join(pagePath,content,L"StarWish.html")&&resourceToDisk(101,content,pagePath)
        &&join(dllPath,root,L"WebView2Loader.dll");
}
#endif
static void failover(void){
    if(!closing && window)PostMessageW(window,WM_FALLBACK,0,0);
}
static void fit(void) {
    if(!controller||!window||IsIconic(window))return;
    RECT r; GetClientRect(window,&r);
    ICoreWebView2Controller_put_Bounds(controller,r);
}
static void focus(void) {
    if(controller&&!closing)ICoreWebView2Controller_MoveFocus(controller,COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
}
typedef ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler EnvCB;
typedef ICoreWebView2CreateCoreWebView2ControllerCompletedHandler CtrlCB;
typedef ICoreWebView2NavigationCompletedEventHandler DoneCB;
typedef ICoreWebView2NavigationStartingEventHandler StartCB;

// All event handlers are static for the lifetime of the single UI thread.
#define DECLARE_CALLBACK(name,kind,id) \
static HRESULT STDMETHODCALLTYPE name##Query(kind *self,REFIID riid,void **out){ \
 if(!out)return E_POINTER; *out=NULL; \
 if(!IsEqualGUID(riid,&unknownID)&&!IsEqualGUID(riid,&id))return E_NOINTERFACE; \
 *out=self;return S_OK;} \
static ULONG STDMETHODCALLTYPE name##Ref(kind *self){(void)self;return 2;} \
static ULONG STDMETHODCALLTYPE name##Unref(kind *self){(void)self;return 1;}
#define INSTALL_CALLBACK(name,kind,vtType) \
static vtType name##Table={name##Query,name##Ref,name##Unref,name##Invoke}; \
static kind name##Callback={&name##Table};

#define MILL_CLASS L"AstralWishMillWindow"
#define WM_MILL_OPEN (WM_APP+21)
#define WM_MILL_FOCUS (WM_APP+22)
static ICoreWebView2Environment *appEnv;
static ICoreWebView2Controller *millCtl;
static ICoreWebView2 *millWeb;
static HWND millWindow;
static BOOL millPending;
static WCHAR millUri[2080];

DECLARE_CALLBACK(start,StartCB,startID)
static HRESULT STDMETHODCALLTYPE startInvoke(StartCB *self,ICoreWebView2 *web,ICoreWebView2NavigationStartingEventArgs *args){
    (void)self;(void)web;
    LPWSTR addr=NULL;
    if(SUCCEEDED(ICoreWebView2NavigationStartingEventArgs_get_Uri(args,&addr))&&addr){
        if(lstrcmpiW(addr,web==millWeb?millUri:uri)!=0 && wcsncmp(addr,L"blob:",5)!=0)
            ICoreWebView2NavigationStartingEventArgs_put_Cancel(args,TRUE);
        CoTaskMemFree(addr);
    }
    return S_OK;
}
INSTALL_CALLBACK(start,StartCB,ICoreWebView2NavigationStartingEventHandlerVtbl)
DECLARE_CALLBACK(done,DoneCB,doneID)
static HRESULT STDMETHODCALLTYPE doneInvoke(DoneCB *self,ICoreWebView2 *web,ICoreWebView2NavigationCompletedEventArgs *args){
    (void)self;(void)web;
    if(closing||online)return S_OK;
    BOOL ok=FALSE;
    ICoreWebView2NavigationCompletedEventArgs_get_IsSuccess(args,&ok);
    if(!ok){failover();return S_OK;}
    online=TRUE;KillTimer(window,11);fit();
    ICoreWebView2Controller_put_IsVisible(controller,TRUE);focus();
    return S_OK;
}
INSTALL_CALLBACK(done,DoneCB,ICoreWebView2NavigationCompletedEventHandlerVtbl)

#define WM_FULLSCREEN (WM_APP+2)
#define CMD_DETAILS 0x1050
static BOOL full=FALSE;
static WINDOWPLACEMENT placement;
static void toggleScreen(HWND h){
 if(!full){
    MONITORINFO info={0};info.cbSize=sizeof(info);placement.length=sizeof(placement);
    if(!GetWindowPlacement(h,&placement)||!GetMonitorInfoW(MonitorFromWindow(h,MONITOR_DEFAULTTONEAREST),&info))return;
    full=TRUE;
    SetWindowLongPtrW(h,GWL_STYLE,GetWindowLongPtrW(h,GWL_STYLE)&~(LONG_PTR)WS_OVERLAPPEDWINDOW);
    RECT r=info.rcMonitor;
    SetWindowPos(h,HWND_TOP,r.left,r.top,r.right-r.left,r.bottom-r.top,SWP_FRAMECHANGED|SWP_NOOWNERZORDER);
 }else{
    full=FALSE;
    SetWindowLongPtrW(h,GWL_STYLE,GetWindowLongPtrW(h,GWL_STYLE)|WS_OVERLAPPEDWINDOW);
    SetWindowPlacement(h,&placement);
    SetWindowPos(h,NULL,0,0,0,0,SWP_NOSIZE|SWP_NOMOVE|SWP_NOZORDER|SWP_FRAMECHANGED|SWP_NOOWNERZORDER);
 }
 fit();
}
typedef ICoreWebView2AcceleratorKeyPressedEventHandler KeyCB;
static const GUID keyID={0xb29c7e28,0xfa79,0x41a8,{0x8e,0x44,0x65,0x81,0x1c,0x76,0xdc,0xb2}};
DECLARE_CALLBACK(keys,KeyCB,keyID)
static HRESULT STDMETHODCALLTYPE keysInvoke(KeyCB *self,ICoreWebView2Controller *web,ICoreWebView2AcceleratorKeyPressedEventArgs *args){
 (void)self;(void)web;
 UINT vk=0;COREWEBVIEW2_KEY_EVENT_KIND kind;INT status=0;
 if(SUCCEEDED(ICoreWebView2AcceleratorKeyPressedEventArgs_get_VirtualKey(args,&vk))&&vk==VK_F11&&SUCCEEDED(ICoreWebView2AcceleratorKeyPressedEventArgs_get_KeyEventKind(args,&kind))){
    ICoreWebView2AcceleratorKeyPressedEventArgs_put_Handled(args,TRUE);
    ICoreWebView2AcceleratorKeyPressedEventArgs_get_KeyEventLParam(args,&status);
    if(kind==COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN&&!(status&(1<<30)))PostMessageW(window,WM_FULLSCREEN,0,0);
 }
 return S_OK;
}
INSTALL_CALLBACK(keys,KeyCB,ICoreWebView2AcceleratorKeyPressedEventHandlerVtbl)
static void adjustMill(void){
 if(millCtl&&millWindow&&!IsIconic(millWindow)){
  RECT r;GetClientRect(millWindow,&r);ICoreWebView2Controller_put_Bounds(millCtl,r);
 }
}
static void raiseApp(HWND target){
 if(!target)return;
 ShowWindow(target,IsIconic(target)?SW_RESTORE:SW_SHOW);
 SetForegroundWindow(target);
}
static LRESULT CALLBACK millProc(HWND h,UINT m,WPARAM w,LPARAM l){
 switch(m){
  case WM_GETMINMAXINFO:{
   MINMAXINFO *b=(MINMAXINFO*)l;b->ptMinTrackSize.x=650;b->ptMinTrackSize.y=530;return 0;
  }
  case WM_SIZE:adjustMill();return 0;
  case WM_MOVE:if(millCtl)ICoreWebView2Controller_NotifyParentWindowPositionChanged(millCtl);return 0;
  case WM_SETFOCUS:if(millCtl)ICoreWebView2Controller_MoveFocus(millCtl,COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);return 0;
  case WM_DPICHANGED:{RECT *r=(RECT*)l;SetWindowPos(h,NULL,r->left,r->top,r->right-r->left,r->bottom-r->top,SWP_NOZORDER|SWP_NOACTIVATE);return 0;}
  case WM_DESTROY:
   millWindow=NULL;
   if(!closing&&browser)ICoreWebView2_PostWebMessageAsString(browser,L"closed");
   if(millCtl)ICoreWebView2Controller_Close(millCtl);
   if(millWeb){ICoreWebView2_Release(millWeb);millWeb=NULL;}
   if(millCtl){ICoreWebView2Controller_Release(millCtl);millCtl=NULL;}
   return 0;
 }
 return DefWindowProcW(h,m,w,l);
}
typedef ICoreWebView2WebMessageReceivedEventHandler MsgCB;
static const GUID msgID={0x57213f19,0x00e6,0x49fa,{0x8e,0x07,0x89,0x8e,0xa0,0x1e,0xcb,0xd2}};
DECLARE_CALLBACK(bridge,MsgCB,msgID)
static HRESULT STDMETHODCALLTYPE bridgeInvoke(MsgCB *self,ICoreWebView2 *web,ICoreWebView2WebMessageReceivedEventArgs *args){
 (void)self;
 if(closing||!browser)return S_OK;
 LPWSTR data=NULL;
 if(FAILED(ICoreWebView2WebMessageReceivedEventArgs_TryGetWebMessageAsString(args,&data))||!data)return S_OK;
 if(web==browser){
  if(!lstrcmpW(data,L"open"))PostMessageW(window,WM_MILL_OPEN,0,0);
  else if(!lstrcmpW(data,L"reset")&&millWindow)PostMessageW(millWindow,WM_CLOSE,0,0);
  else if(millWeb&&data[0]=='{'&&lstrlenW(data)<8192)ICoreWebView2_PostWebMessageAsString(millWeb,data);
 }else if(web==millWeb){
  if(!lstrcmpW(data,L"main"))PostMessageW(window,WM_MILL_FOCUS,0,0);
  else if(lstrlenW(data)<160)ICoreWebView2_PostWebMessageAsString(browser,data);
 }
 CoTaskMemFree(data);return S_OK;
}
INSTALL_CALLBACK(bridge,MsgCB,ICoreWebView2WebMessageReceivedEventHandlerVtbl)
DECLARE_CALLBACK(second,CtrlCB,controllerID)
static HRESULT STDMETHODCALLTYPE secondInvoke(CtrlCB *self,HRESULT hr,ICoreWebView2Controller *ctrl){
 (void)self;millPending=FALSE;
 if(closing||!millWindow)return S_OK;
 if(FAILED(hr)||!ctrl)goto fail;
 millCtl=ctrl;ICoreWebView2Controller_AddRef(ctrl);
 if(FAILED(ICoreWebView2Controller_get_CoreWebView2(ctrl,&millWeb))||!millWeb)goto fail;
 ICoreWebView2Settings *prefs=NULL;
 if(SUCCEEDED(ICoreWebView2_get_Settings(millWeb,&prefs))&&prefs){
  ICoreWebView2Settings_put_IsWebMessageEnabled(prefs,TRUE);
  ICoreWebView2Settings_put_AreHostObjectsAllowed(prefs,FALSE);
  ICoreWebView2Settings_put_AreDefaultContextMenusEnabled(prefs,FALSE);
  ICoreWebView2Settings_put_IsStatusBarEnabled(prefs,FALSE);
  ICoreWebView2Settings_Release(prefs);
 }
 ICoreWebView2_3 *v3=NULL;
 if(SUCCEEDED(ICoreWebView2_QueryInterface(millWeb,&view3ID,(void**)&v3))&&v3){
  ICoreWebView2_3_SetVirtualHostNameToFolderMapping(v3,HOST,content,COREWEBVIEW2_HOST_RESOURCE_ACCESS_KIND_DENY_CORS);
  ICoreWebView2_3_Release(v3);
 }
 StringCchPrintfW(millUri,2080,L"%ls#resource",uri);
 EventRegistrationToken e1,e2;
 if(FAILED(ICoreWebView2_add_WebMessageReceived(millWeb,&bridgeCallback,&e1))||
    FAILED(ICoreWebView2_add_NavigationStarting(millWeb,&startCallback,&e2))||
    FAILED(ICoreWebView2_Navigate(millWeb,millUri)))goto fail;
 adjustMill();ICoreWebView2Controller_put_IsVisible(ctrl,TRUE);
 return S_OK;
 fail:
 PostMessageW(millWindow,WM_CLOSE,0,0);
 if(browser)ICoreWebView2_PostWebMessageAsString(browser,L"unavailable");
 return S_OK;
}
INSTALL_CALLBACK(second,CtrlCB,ICoreWebView2CreateCoreWebView2ControllerCompletedHandlerVtbl)
static void openMill(void){
 if(millWindow){raiseApp(millWindow);return;}
 if(!appEnv||millPending||closing)return;
 MONITORINFO info={0};info.cbSize=sizeof(info);
 if(!GetMonitorInfoW(MonitorFromWindow(window,MONITOR_DEFAULTTONEAREST),&info))return;
 RECT work=info.rcWork;
 UINT dpi=GetDpiForWindow(window);
 int w=min(work.right-work.left,MulDiv(1200,dpi,96)),h=min(work.bottom-work.top,MulDiv(830,dpi,96));
 millWindow=CreateWindowExW(WS_EX_APPWINDOW,MILL_CLASS,L"星愿手记  ·  溪谷山庄",WS_OVERLAPPEDWINDOW|WS_CLIPCHILDREN,
   (work.left+work.right-w)/2,(work.top+work.bottom-h)/2,w,h,NULL,NULL,GetModuleHandleW(NULL),NULL);
 if(!millWindow){ICoreWebView2_PostWebMessageAsString(browser,L"unavailable");return;}
 ShowWindow(millWindow,SW_SHOW);UpdateWindow(millWindow);
 millPending=TRUE;
 if(FAILED(ICoreWebView2Environment_CreateCoreWebView2Controller(appEnv,millWindow,&secondCallback))){
  millPending=FALSE;DestroyWindow(millWindow);ICoreWebView2_PostWebMessageAsString(browser,L"unavailable");
 }
}

DECLARE_CALLBACK(ctrl,CtrlCB,controllerID)
static HRESULT STDMETHODCALLTYPE ctrlInvoke(CtrlCB *self,HRESULT hr,ICoreWebView2Controller *ctrl) {
    (void)self;
    if(closing)return S_OK;
    if(FAILED(hr)||!ctrl){failover();return S_OK;}
    controller=ctrl;
    ICoreWebView2Controller_AddRef(ctrl);
    ICoreWebView2Controller_put_IsVisible(ctrl,FALSE);
    if(FAILED(ICoreWebView2Controller_get_CoreWebView2(ctrl,&browser))||!browser){failover();return S_OK;}
    ICoreWebView2Settings *settings=NULL;
    if(SUCCEEDED(ICoreWebView2_get_Settings(browser,&settings))&&settings){
        ICoreWebView2Settings_put_IsWebMessageEnabled(settings,TRUE);
        ICoreWebView2Settings_put_AreHostObjectsAllowed(settings,FALSE);
        ICoreWebView2Settings_put_AreDefaultContextMenusEnabled(settings,FALSE);
        ICoreWebView2Settings_put_IsStatusBarEnabled(settings,FALSE);
        ICoreWebView2Settings_Release(settings);
    }
    ICoreWebView2_3 *v3=NULL;
    if(SUCCEEDED(ICoreWebView2_QueryInterface(browser,&view3ID,(void**)&v3))&&v3){
        if(SUCCEEDED(ICoreWebView2_3_SetVirtualHostNameToFolderMapping(v3,HOST,content,COREWEBVIEW2_HOST_RESOURCE_ACCESS_KIND_DENY_CORS)))
            StringCchCopyW(uri,2048,HOME);
        ICoreWebView2_3_Release(v3);
    }
    if(!uri[0]){
        DWORD len=2048;
        if(FAILED(UrlCreateFromPathW(pagePath,uri,&len,0))){failover();return S_OK;}
    }
    fit();
    EventRegistrationToken st,done,kb,msg;
    ICoreWebView2_add_WebMessageReceived(browser,&bridgeCallback,&msg);
    ICoreWebView2Controller_add_AcceleratorKeyPressed(controller,&keysCallback,&kb);
    if(FAILED(ICoreWebView2_add_NavigationStarting(browser,&startCallback,&st))||
       FAILED(ICoreWebView2_add_NavigationCompleted(browser,&doneCallback,&done))||
       FAILED(ICoreWebView2_Navigate(browser,uri)))failover();
    return S_OK;
}
INSTALL_CALLBACK(ctrl,CtrlCB,ICoreWebView2CreateCoreWebView2ControllerCompletedHandlerVtbl)
DECLARE_CALLBACK(env,EnvCB,envID)
static HRESULT STDMETHODCALLTYPE envInvoke(EnvCB *self,HRESULT hr,ICoreWebView2Environment *env) {
    (void)self;
    if(!closing&&SUCCEEDED(hr)&&env){appEnv=env;ICoreWebView2Environment_AddRef(env);}
    if(!closing&&(FAILED(hr)||!env||FAILED(ICoreWebView2Environment_CreateCoreWebView2Controller(env,window,&ctrlCallback))))failover();
    return S_OK;
}
INSTALL_CALLBACK(env,EnvCB,ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandlerVtbl)
static LRESULT CALLBACK procedure(HWND h,UINT m,WPARAM w,LPARAM l) {
    switch(m){
        case WM_MILL_OPEN:openMill();return 0;
        case WM_MILL_FOCUS:raiseApp(window);return 0;
        case WM_FULLSCREEN:toggleScreen(h);return 0;
        case WM_SYSCOMMAND:
            if((w&0xFFF0)==CMD_DETAILS){
                WCHAR fn[MAX_PATH];
                if(join(fn,root,L"Credits.txt")&&resourceToDisk(103,root,fn))ShellExecuteW(h,L"open",fn,NULL,root,SW_SHOWNORMAL);
                return 0;
            }
            break;
        case WM_GETMINMAXINFO:{
            MINMAXINFO *mm=(MINMAXINFO*)l;
            mm->ptMinTrackSize.x=720;mm->ptMinTrackSize.y=540;return 0;
        }
        case WM_SIZE:fit();return 0;
        case WM_MOVE:if(controller)ICoreWebView2Controller_NotifyParentWindowPositionChanged(controller);return 0;
        case WM_DPICHANGED:{
            RECT *r=(RECT*)l;
            SetWindowPos(h,NULL,r->left,r->top,r->right-r->left,r->bottom-r->top,SWP_NOZORDER|SWP_NOACTIVATE);return 0;
        }
        case WM_SETFOCUS:if(online)focus();return 0;
        case WM_PAINT:{
            PAINTSTRUCT ps;
            HDC dc=BeginPaint(h,&ps);
            if(!online) {
                RECT r;GetClientRect(h,&r);FillRect(dc,&r,dark);
                SetBkMode(dc,TRANSPARENT);SetTextColor(dc,RGB(255,221,161));
                DrawTextW(dc,L"正在载入星愿手记…",-1,&r,DT_CENTER|DT_SINGLELINE|DT_VCENTER);
            }
            EndPaint(h,&ps);return 0;
        }
        case WM_TIMER:if(w==11&&!online)failover();return 0;
        case WM_FALLBACK:{
            if(closing||online)return 0;
            closing=TRUE;KillTimer(h,11);
            if((INT_PTR)ShellExecuteW(h,L"open",pagePath,NULL,content,SW_SHOWNORMAL)<=32){
                MessageBoxW(h,L"无法启动 WebView2。请检查是否已安装 WebView2 运行时。",TITLE,MB_ICONWARNING);
            }
            DestroyWindow(h);return 0;
        }
        case WM_DESTROY:
            closing=TRUE;KillTimer(h,11);
            if(millWindow)DestroyWindow(millWindow);
            if(appEnv){ICoreWebView2Environment_Release(appEnv);appEnv=NULL;}
            if(controller)ICoreWebView2Controller_Close(controller);
            if(browser){ICoreWebView2_Release(browser);browser=NULL;}
            if(controller){ICoreWebView2Controller_Release(controller);controller=NULL;}
            PostQuitMessage(0);return 0;
    }
    return DefWindowProcW(h,m,w,l);
}
typedef HRESULT (STDAPICALLTYPE *CreateFn)(PCWSTR,PCWSTR,ICoreWebView2EnvironmentOptions*,EnvCB*);
int WINAPI WinMain(HINSTANCE me,HINSTANCE prev,LPSTR cmd,int how) {
    (void)prev;(void)cmd;
    HANDLE mutex=CreateMutexW(NULL,FALSE,SINGLETON);
    if(mutex&&GetLastError()==ERROR_ALREADY_EXISTS){
        HWND found=FindWindowW(CLASSNAME,NULL);
        if(found){if(IsIconic(found))ShowWindow(found,SW_RESTORE);SetForegroundWindow(found);}
        CloseHandle(mutex);return 0;
    }
    HRESULT com=CoInitializeEx(NULL,COINIT_APARTMENTTHREADED);
    if(!prepare()){
        MessageBoxW(NULL,PREP_ERROR,TITLE,MB_ICONERROR);return 1;
    }
    HMODULE loader=NULL;
    if(SUCCEEDED(com)&&resourceToDisk(102,root,dllPath))
        loader=LoadLibraryExW(dllPath,NULL,LOAD_LIBRARY_SEARCH_SYSTEM32|LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR);
    CreateFn create=loader?(CreateFn)(void*)GetProcAddress(loader,"CreateCoreWebView2EnvironmentWithOptions"):NULL;
    dark=CreateSolidBrush(RGB(15,29,62));
    WNDCLASSEXW cls={0};cls.cbSize=sizeof(cls);cls.hInstance=me;cls.lpszClassName=CLASSNAME;
    cls.lpfnWndProc=procedure;cls.hCursor=LoadCursorW(NULL,IDC_ARROW);cls.hbrBackground=dark;
    cls.hIcon=LoadIconW(me,MAKEINTRESOURCEW(1));cls.hIconSm=cls.hIcon;
    if(!RegisterClassExW(&cls))return 1;
    cls.lpfnWndProc=millProc;cls.lpszClassName=MILL_CLASS;
    if(!RegisterClassExW(&cls))return 1;
    RECT work;SystemParametersInfoW(SPI_GETWORKAREA,0,&work,0);
    int width=work.right-work.left,height=work.bottom-work.top;
    UINT dpi=GetDpiForSystem();
    int ww=min(width,MulDiv(1312,dpi,96)),hh=min(height,MulDiv(808,dpi,96));
    DWORD style=WS_OVERLAPPEDWINDOW|WS_CLIPCHILDREN;
    window=CreateWindowExW(0,CLASSNAME,TITLE,style,work.left+(width-ww)/2,work.top+(height-hh)/2,ww,hh,NULL,NULL,me,NULL);
    if(!window)return 1;
    HMENU menu=GetSystemMenu(window,FALSE);
    if(menu){AppendMenuW(menu,MF_SEPARATOR,0,NULL);AppendMenuW(menu,MF_STRING,CMD_DETAILS,L"关于星愿手记及第三方许可");}
    ShowWindow(window,(ww==width||hh==height)?SW_SHOWMAXIMIZED:how);UpdateWindow(window);
    SetTimer(window,11,25000,NULL);
    if(!create||FAILED(create(NULL,dataPath,NULL,&envCallback)))failover();
    MSG message;
    while(GetMessageW(&message,NULL,0,0)>0){TranslateMessage(&message);DispatchMessageW(&message);}
    if(SUCCEEDED(com))CoUninitialize();
#ifdef FRIEND_EDITION
    if(card!=INVALID_HANDLE_VALUE)CloseHandle(card);
#endif
    if(mutex)CloseHandle(mutex);
    return 0;
}
