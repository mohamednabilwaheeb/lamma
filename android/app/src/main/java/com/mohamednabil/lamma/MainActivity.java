package com.mohamednabil.lamma;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.ArrayList;
import java.util.List;

/** غلاف خفيف: بيفتح اللعبة المنشورة، فأي تحديث للموقع بيوصل هنا لوحده. */
public class MainActivity extends Activity {
  static final String HOST = "mohamednabilwaheeb.github.io", HOME = "https://" + HOST + "/lamma/";
  WebView web;
  PermissionRequest pending;

  static boolean ours(Uri u) {
    return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null && (u.getPath().equals("/lamma") || u.getPath().startsWith("/lamma/"));
  }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    setVolumeControlStream(AudioManager.STREAM_MUSIC);
    web = new WebView(this);
    web.setBackgroundColor(0xFF6D1326);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    s.setUserAgentString(s.getUserAgentString() + " LammaApp/" + 1);
    web.addJavascriptInterface(new Bridge(), "LammaApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (ours(r.getUrl()) && !r.getUrl().getPath().endsWith(".apk")) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception ignored) {}
        return true;
      }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
        if (r.isForMainFrame()) v.loadUrl("file:///android_asset/offline.html");
      }
      @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) { recreate(); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(PermissionRequest r) { runOnUiThread(() -> ask(r)); }
    });
    if (b == null || web.restoreState(b) == null) open(getIntent());
  }

  void open(Intent i) {
    Uri u = i == null ? null : i.getData();
    web.loadUrl(ours(u) ? HOME + (u.getEncodedFragment() == null ? "" : "#" + u.getEncodedFragment()) : HOME);
  }

  @Override protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    if (i.getData() != null && ours(i.getData()) && i.getData().getFragment() != null && i.getData().getFragment().matches("\\d{6}"))
      web.evaluateJavascript("window.lammaCode&&lammaCode('" + i.getData().getFragment() + "')", null);
  }

  /** الكاميرا والمايك: لموقع اللعبة بس، وبعد موافقة صاحب الموبايل. */
  void ask(PermissionRequest r) {
    Uri o = r.getOrigin();
    if (!"https".equals(o.getScheme()) || !HOST.equals(o.getHost())) { r.deny(); return; }
    List<String> need = new ArrayList<>();
    for (String x : r.getResources()) { String p = perm(x); if (p != null && checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) need.add(p); }
    if (need.isEmpty()) { grant(r); return; }
    if (pending != null) pending.deny();
    pending = r;
    requestPermissions(need.toArray(new String[0]), 1);
  }
  static String perm(String res) {
    if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) return Manifest.permission.CAMERA;
    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) return Manifest.permission.RECORD_AUDIO;
    return null;
  }
  void grant(PermissionRequest r) {
    List<String> ok = new ArrayList<>();
    for (String x : r.getResources()) { String p = perm(x); if (p != null && checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED) ok.add(x); }
    if (ok.size() == r.getResources().length) r.grant(ok.toArray(new String[0])); else r.deny();
  }
  @Override public void onRequestPermissionsResult(int c, String[] p, int[] g) {
    if (c == 1 && pending != null) { PermissionRequest r = pending; pending = null; grant(r); }
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.lammaBack&&lammaBack())", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
  }
  @Override protected void onResume() { super.onResume(); getSystemService(NotificationManager.class).cancel(1); }
  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  class Bridge {
    @JavascriptInterface public int version() { return 1; }
    @JavascriptInterface public void home() { runOnUiThread(() -> web.loadUrl(HOME)); }
    @JavascriptInterface public void share(String t) {
      Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t);
      runOnUiThread(() -> startActivity(Intent.createChooser(i, "ابعت لأصحابك")));
    }
    @JavascriptInterface public void askNotify() {
      if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
        runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 2));
    }
    @JavascriptInterface public void notify(String text) {
      NotificationManager m = getSystemService(NotificationManager.class);
      Notification.Builder n;
      if (Build.VERSION.SDK_INT >= 26) { m.createNotificationChannel(new NotificationChannel("inv", "دعوات اللعب", NotificationManager.IMPORTANCE_HIGH)); n = new Notification.Builder(MainActivity.this, "inv"); }
      else n = new Notification.Builder(MainActivity.this).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
      PendingIntent pi = PendingIntent.getActivity(MainActivity.this, 0, new Intent(MainActivity.this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
      m.notify(1, n.setSmallIcon(android.R.drawable.ic_menu_call).setColor(0xFF6D1326).setContentTitle("لمّة").setContentText(text).setAutoCancel(true).setContentIntent(pi).build());
    }
  }
}
