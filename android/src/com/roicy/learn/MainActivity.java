package com.roicy.learn;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public final class MainActivity extends Activity {
    static final String ORIGIN = "https://appassets.androidplatform.net";
    static final String HOME = ORIGIN + "/assets/index.html";
    private static final int AUDIO_WEB = 1, AUDIO_SYSTEM = 2, EXPORT = 3, IMPORT = 4;
    private WebView web;
    private PhoneSpeech speech;
    private String backup;
    private ValueCallback<Uri[]> fileInput;
    private PermissionRequest pendingAudio;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout layout = new FrameLayout(this);
        layout.setBackgroundColor(Color.WHITE);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(245,248,253));
        layout.addView(web);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            layout.setOnApplyWindowInsetsListener((v,ins)->{
                android.graphics.Insets b=ins.getInsets(WindowInsets.Type.systemBars()
                        |WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(b.left,b.top,b.right,b.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(layout);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::navigateBack);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setSaveFormData(false);
        s.setTextZoom(100);
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        WebView.setWebContentsDebuggingEnabled(false);
        CookieManager.getInstance().setAcceptCookie(false);
        speech = new PhoneSpeech(this);
        web.setWebViewClient(new LocalOnly());
        web.setWebChromeClient(new BrowserFeatures());
        web.addJavascriptInterface(new KeyVault(getApplicationContext()), "ZhizhanVault");
        web.addJavascriptInterface(new Actions(), "ZhizhanApp");
        web.addJavascriptInterface(speech, "ZhizhanSpeech");
        web.loadUrl(HOME);
    }

    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",null,
                new ByteArrayInputStream(new byte[0]));
    }
    private final class LocalOnly extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String url=request.getUrl().toString();
            if (request.isForMainFrame() && HOME.equals(url) && "GET".equals(request.getMethod())) {
                try {
                    Map<String,String> headers=new HashMap<>();
                    headers.put("Cache-Control","no-store");
                    headers.put("X-Content-Type-Options","nosniff");
                    headers.put("Content-Security-Policy",
                        "default-src 'none'; script-src 'sha256-"+AppPolicy.SCRIPT+"'; "+
                        "img-src data:; style-src 'unsafe-inline'; connect-src https://api.deepseek.com; "+
                        "frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
                    return new WebResourceResponse("text/html","UTF-8",200,"OK",headers,
                            getAssets().open("index.html"));
                } catch (IOException ignored) {return blocked();}
            }
            if (!request.isForMainFrame() && (url.equals("https://api.deepseek.com/models") ||
                     url.equals("https://api.deepseek.com/chat/completions") ||
                     url.equals("https://api.deepseek.com/v1/tools/asr"))) return null;
            return blocked();
        }
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri target=request.getUrl();
            if (request.isForMainFrame()&&HOME.equals(target.toString()))return false;
            // Never attach the Java bridge to remote content, including our own reference links.
            if (request.isForMainFrame()&&request.hasGesture()&&"https".equals(target.getScheme())
                    &&target.getHost()!=null) openLink(target);
            return true;
        }
    }

    private void openLink(Uri url) {
        try {startActivity(new Intent(Intent.ACTION_VIEW,url).addCategory(Intent.CATEGORY_BROWSABLE));}
        catch (ActivityNotFoundException e) {message("没有可用的浏览器");}
    }
    private boolean hasAudio() {
        return checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED;
    }
    void requestSpeechPermission() {
        if (hasAudio()) speech.permission(true);
        else requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},AUDIO_SYSTEM);
    }
    private final class BrowserFeatures extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest p) {
            String origin=p.getOrigin().toString();
            if (!(ORIGIN.equals(origin)||(ORIGIN+"/").equals(origin))||!isHome()||pendingAudio!=null||
                    p.getResources().length!=1||!PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(p.getResources()[0])){
                p.deny();return;
            }
            if(hasAudio())p.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else {
                pendingAudio=p;
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, AUDIO_WEB);
            }
        }
        @Override public void onPermissionRequestCanceled(PermissionRequest p) {
            if(p==pendingAudio)pendingAudio=null;
        }
        @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params) {
            if (!isHome()||fileInput!=null)return false;
            fileInput=callback;
            try {
                Intent open=new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                open.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","text/plain","application/octet-stream"});
                startActivityForResult(open,IMPORT);
            } catch(ActivityNotFoundException e){
                fileInput=null;callback.onReceiveValue(null);message("无法打开文件选择器");
            }
            return true;
        }
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        boolean granted=results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED&&isHome();
        if(code==AUDIO_SYSTEM)speech.permission(granted);
        if(code==AUDIO_WEB&&pendingAudio!=null){
            PermissionRequest p=pendingAudio;
            pendingAudio=null;
            if(granted)p.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else p.deny();
        }
    }
    private final class Actions {
        @JavascriptInterface public void exportBackup(String json) {
            if(json==null||json.length()>8000000)return;
            runOnUiThread(()->{
                if(!isHome()||backup!=null)return;
                backup=json;
                Intent create=new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                        .putExtra(Intent.EXTRA_TITLE,"知栈-学习记录-"+
                                new SimpleDateFormat("yyyy-MM-dd",Locale.ROOT).format(new Date())+".json");
                try {startActivityForResult(create,EXPORT);}
                catch(ActivityNotFoundException e){backup=null;message("无法打开保存对话框");}
            });
        }
    }
    @Override protected void onActivityResult(int code,int status,Intent data) {
        super.onActivityResult(code,status,data);
        Uri uri=status==RESULT_OK&&data!=null?data.getData():null;
        if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
        if(code==IMPORT&&fileInput!=null){
            ValueCallback<Uri[]> cb=fileInput;
            fileInput=null;
            cb.onReceiveValue(uri==null?null:new Uri[]{uri});
        }
        if(code==EXPORT){
            final String json=backup;
            backup=null;
            final Uri destination=uri;
            if(json!=null&&destination!=null)new Thread(()->{
                try(OutputStream out=getContentResolver().openOutputStream(destination,"wt")){
                    if(out==null)throw new IOException();
                    out.write(json.getBytes(StandardCharsets.UTF_8));
                    out.flush();
                } catch(Exception ignored) {runOnUiThread(()->message("未能保存，请重新选择文件"));return;}
                runOnUiThread(()->message("学习记录已导出"));
            },"save-backup").start();
        }
    }
    void message(String msg){Toast.makeText(this,msg,Toast.LENGTH_SHORT).show();}
    boolean isHome(){return web!=null&&HOME.equals(web.getUrl());}
    void js(String source){
        runOnUiThread(()->{if(isHome())web.evaluateJavascript(source,null);});
    }
    private void navigateBack(){
        if(!isHome()){finish();return;}
        web.evaluateJavascript("window.phoneBack ? window.phoneBack() : false",result->{
            if(!"true".equals(result))moveTaskToBack(true);
        });
    }
    @Override public void onBackPressed(){navigateBack();}
    @Override protected void onPause(){
        if(web!=null)web.onPause();
        super.onPause();
    }
    @Override protected void onResume(){
        super.onResume();
        if(web!=null)web.onResume();
    }
    @Override protected void onStop(){
        if(speech!=null)speech.stopAll();
        super.onStop();
    }
    @Override protected void onDestroy(){
        if(fileInput!=null)fileInput.onReceiveValue(null);
        fileInput=null;backup=null;
        if(speech!=null)speech.close();
        if(web!=null){
            web.removeJavascriptInterface("ZhizhanVault");
            web.removeJavascriptInterface("ZhizhanApp");
            web.removeJavascriptInterface("ZhizhanSpeech");
            web.destroy();web=null;
        }
        super.onDestroy();
    }
}
