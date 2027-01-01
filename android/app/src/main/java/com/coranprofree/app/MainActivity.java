package com.coranprofree.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MediaPlaybackPlugin.class);
        super.onCreate(savedInstanceState);
    }

    // Keep WebView audio playing when the screen turns off or the app goes to
    // background: BridgeActivity.onPause() pauses the WebView (which cuts audio),
    // so we resume it right after. A foreground service + Media Session keeps the
    // process alive and shows playback controls (see MediaPlaybackService).
    @Override
    public void onPause() {
        super.onPause();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().onResume();
        }
    }
}
