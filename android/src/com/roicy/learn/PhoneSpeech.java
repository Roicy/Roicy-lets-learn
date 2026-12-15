package com.roicy.learn;

import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.webkit.JavascriptInterface;

import org.json.JSONObject;
import java.util.ArrayList;
import java.util.Locale;

/** The Android system recognition provider can require network access. */
public final class PhoneSpeech {
    private final MainActivity owner;
    private SpeechRecognizer mic;
    private int session;
    private TextToSpeech speaker;
    private boolean speakerReady;
    private boolean closed;

    PhoneSpeech(MainActivity owner) {this.owner=owner;}
    @JavascriptInterface public boolean canListen(){
        try{return SpeechRecognizer.isRecognitionAvailable(owner);}
        catch(RuntimeException e){return false;}
    }
    @JavascriptInterface public void listen(int id){
        owner.runOnUiThread(()->{
            if(closed||!owner.isHome())return;
            cancelMic();
            session=id;
            owner.requestSpeechPermission();
        });
    }
    private void send(int id,String kind,String value) {
        owner.js("window.phoneSpeechEvent("+id+",'"+kind+"',"+JSONObject.quote(value)+")");
    }
    private void cancelMic(){
        session=0;
        if(mic!=null){
            SpeechRecognizer old=mic;
            mic=null;
            old.cancel();
            old.destroy();
        }
    }
    void permission(boolean granted){
        final int id=session;
        if(closed||id==0)return;
        if(!granted){send(id,"error","not-allowed");session=0;return;}
        try {
            mic=SpeechRecognizer.createSpeechRecognizer(owner);
            mic.setRecognitionListener(new RecognitionListener(){
                @Override public void onReadyForSpeech(Bundle args){if(session==id)send(id,"start","");}
                @Override public void onBeginningOfSpeech(){}
                @Override public void onRmsChanged(float level){}
                @Override public void onBufferReceived(byte[] bytes){}
                @Override public void onEndOfSpeech(){}
                @Override public void onEvent(int eventType,Bundle params){}
                @Override public void onError(int code){
                    if(session!=id)return;
                    String type="no-speech";
                    if(code==SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS)type="not-allowed";
                    if(code==SpeechRecognizer.ERROR_AUDIO)type="audio-capture";
                    if(code==SpeechRecognizer.ERROR_NETWORK||code==SpeechRecognizer.ERROR_NETWORK_TIMEOUT)type="network";
                    if(code==SpeechRecognizer.ERROR_CLIENT||code==SpeechRecognizer.ERROR_RECOGNIZER_BUSY)type="service-not-allowed";
                    send(id,"error",type);
                    cancelMic();
                }
                private void text(Bundle b,boolean end){
                    if(session!=id)return;
                    ArrayList<String> values=b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if(values!=null&&!values.isEmpty())send(id,"result",values.get(0));
                    if(end){send(id,"end","");cancelMic();}
                }
                @Override public void onPartialResults(Bundle b){text(b,false);}
                @Override public void onResults(Bundle b){text(b,true);}
            });
            Intent intent=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                    .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    .putExtra(RecognizerIntent.EXTRA_LANGUAGE,"zh-CN")
                    .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,true)
                    .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);
            mic.startListening(intent);
        }catch(RuntimeException e){send(id,"error","service-not-allowed");cancelMic();}
    }
    @JavascriptInterface public void finishListening(int id,boolean abort){
        owner.runOnUiThread(()->{
            if(session!=id)return;
            if(!abort&&mic!=null)mic.stopListening();
            else cancelMic();
        });
    }

    private int phrase;
    private String waiting;
    @JavascriptInterface public void speak(int number,String value){
        owner.runOnUiThread(()->{
            if(closed||!owner.isHome()||value==null||value.length()>4000)return;
            phrase=number;
            waiting=value;
            if(speakerReady){read();return;}
            if(speaker!=null)return;
            try{
                speaker=new TextToSpeech(owner,status->owner.runOnUiThread(()->{
                    if(closed)return;
                    if(status==TextToSpeech.SUCCESS&&speaker!=null){
                        speaker.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                            @Override public void onStart(String key){}
                            @Override public void onError(String key){done(key,false);}
                            @Override public void onDone(String key){done(key,true);}
                        });
                        speakerReady=true;
                        read();
                    }else ttsFailed();
                }));
            }catch(RuntimeException e){ttsFailed();}
        });
    }
    private void read(){
        if(waiting==null)return;
        String value=waiting;
        waiting=null;
        try{
            for(Voice v:speaker.getVoices()){
                Locale tag=v.getLocale();
                if("zh".equals(tag.getLanguage())&&("CN".equals(tag.getCountry())||tag.getCountry().isEmpty())
                        &&!v.isNetworkConnectionRequired()&&speaker.setVoice(v)==TextToSpeech.SUCCESS){
                    if(speaker.speak(value,TextToSpeech.QUEUE_FLUSH,null,Integer.toString(phrase))==TextToSpeech.SUCCESS)return;
                }
            }
        }catch(RuntimeException ignored){}
        ttsFailed();
    }
    private void done(String key,boolean ok){
        owner.runOnUiThread(()->{
            if(Integer.toString(phrase).equals(key)){
                send(phrase,ok?"spoken":"silent","");
                phrase=0;
            }
        });
    }
    private void ttsFailed(){
        send(phrase,"silent","");
        phrase=0;waiting=null;
        if(speaker!=null)speaker.shutdown();
        speaker=null;speakerReady=false;
    }
    private void stopReading(){
        waiting=null;
        if(phrase!=0)send(phrase,"spoken","");
        phrase=0;
        if(speaker!=null)speaker.stop();
    }
    @JavascriptInterface public void quiet(){owner.runOnUiThread(this::stopReading);}
    void stopAll(){
        if(session!=0)send(session,"end","");
        cancelMic();
        stopReading();
    }
    void close(){
        closed=true;
        stopAll();
        if(speaker!=null)speaker.shutdown();
        speaker=null;
    }
}
